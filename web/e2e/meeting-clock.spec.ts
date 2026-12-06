import { expect, test } from '@playwright/test';
import { fakeSfu, fakeSfuLaunchArgs } from './fake-sfu';
import { defaultState, mockApi } from './mock-api';

// The meeting time is the room's, not the viewer's: someone who joins late
// sees how long the meeting has really run. The page's clock runs 30 minutes
// ahead of the fake server's, as if the room had started half an hour before
// this guest arrived, so a clock counting from the guest's own join would
// read 0:00 instead.

test.use({ launchOptions: { args: fakeSfuLaunchArgs } });

const late = 30 * 60_000;

test('a late joiner sees how long the meeting has run, then both lengths on leaving', async ({
  page
}) => {
  await page.clock.install({ time: Date.now() + late });
  const state = defaultState();
  state.signedIn = false;
  state.rooms[0] = { ...state.rooms[0], lobby_enabled: false };
  await mockApi(page, state);
  await fakeSfu(page);
  await page.goto('/m/standup');
  await page.locator('input[name="name"]').fill('Late Guest');
  await page.getByRole('button', { name: 'Join meeting' }).click();

  const duration = page.getByTestId('meeting-duration');
  await expect(duration).toContainText(/0:30:\d\d/, { timeout: 20_000 });
  await page.clock.fastForward('10:00');
  await expect(duration).toContainText(/0:40:\d\d/);
  // The wall clock stays beside it.
  await expect(page.getByTestId('stage-clock')).toBeVisible();

  await page.getByRole('button', { name: 'Leave' }).click();
  await expect(page.getByTestId('meeting-summary')).toHaveText(
    /^It has run 0:40:\d\d\. You were in it for 0:10:\d\d\.$/
  );
});
