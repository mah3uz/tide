import { expect, test } from '@playwright/test';
import { fakeSfu, fakeSfuLaunchArgs } from './fake-sfu';
import { defaultState, mockApi } from './mock-api';

// A shared screen is mostly text: a viewer on a slow link must get fewer
// frames, not fewer pixels. livekit-client's default second layer is half
// resolution, which is what made shared text unreadable.

test.use({ launchOptions: { args: fakeSfuLaunchArgs } });

// A canvas stands in for the screen: real capture would put the desktop's
// share prompt in front of whoever runs the suite.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    MediaDevices.prototype.getDisplayMedia = async function () {
      const canvas = document.createElement('canvas');
      canvas.width = 1920;
      canvas.height = 1080;
      const context = canvas.getContext('2d');
      setInterval(() => context?.fillRect(0, 0, 1920, 1080), 100);
      return canvas.captureStream(15);
    };
  });
});

type BridgeWindow = Window & {
  __tideRoom?: {
    options: { dynacast?: boolean };
    localParticipant: {
      trackPublications: Map<string, { source: string; track?: { sender?: RTCRtpSender } }>;
    };
  };
};

test('the layer a slow viewer gets keeps the full resolution, and dynacast stays off', async ({
  page
}) => {
  const state = defaultState();
  state.signedIn = false;
  state.rooms[0] = { ...state.rooms[0], lobby_enabled: false };
  await mockApi(page, state);
  await fakeSfu(page);
  await page.goto('/m/standup');
  await page.locator('input[name="name"]').fill('Presenter');
  await page.getByRole('button', { name: 'Join meeting' }).click();
  await page.getByRole('button', { name: 'Share screen' }).click({ timeout: 20_000 });

  const published = () =>
    page.evaluate(() => {
      const room = (window as BridgeWindow).__tideRoom;
      const sender = [...(room?.localParticipant.trackPublications.values() ?? [])].find(
        (publication) => publication.source === 'screen_share'
      )?.track?.sender;
      if (!sender) return undefined;
      return {
        layers: sender.getParameters().encodings.map((encoding) => ({
          scale: encoding.scaleResolutionDownBy ?? 1,
          fps: encoding.maxFramerate
        })),
        dynacast: room?.options.dynacast
      };
    });

  await expect.poll(published, { timeout: 15_000 }).toBeDefined();
  const screen = await published();
  // The first layer is the one a slow viewer is moved to.
  expect(screen?.layers[0]).toEqual({ scale: 1, fps: 5 });
  expect(screen?.dynacast).toBe(false);
});
