# Reliable Account Restore, Valid Pantry, and BMI Meal Plans

## What will change

- Fix signed-in startup so NutriNext waits for cloud restoration before deciding whether onboarding is needed.
- Save and restore the complete user state for each signed-in account, including profile, meals, water, streak history, preferences, custom foods, pantry, language, images, and goals.
- Ensure a returning signed-in user with saved profile data goes directly into the app rather than seeing onboarding again.
- Validate each pantry entry before adding it. Known foods are accepted immediately; unfamiliar entries are checked by AI against nutrition knowledge and rejected with a clear message when they are not real foods.
- Repair customized meal-plan generation using a supported Lovable AI model, streaming-safe server execution, stronger error messages, and the user’s BMI, body details, diet, goal, activity, and nutrition targets.
- Keep plans based only on available pantry ingredients, while allowing a separate shopping suggestion list.
- Expand the About page into a detailed guide covering every main screen and usable option, and remove the Technical Manager section entirely.
- Complete unique social metadata for the content pages touched by this work.

## User experience

1. A signed-in returning user sees a short restore state while their saved data loads.
2. If cloud data exists, NutriNext restores it and opens the app immediately.
3. Only a genuinely new user without a saved profile sees onboarding.
4. In Item List, each new entry is checked before it appears in the pantry.
5. Create Meal Plan uses the saved body profile and calculated BMI to prepare a personalized, diet-compatible day plan.
6. About NutriNext becomes the complete in-app explanation of tracking, scoring, streaks, meals, water, custom foods, planner, leaderboard, settings, accounts, guest mode, language, and offline installation.

## Technical details

- Move cloud-profile synchronization to the app root so restoration works on every screen, not only the home page.
- Prevent the empty local profile from overwriting cloud data during the restore race; push only after the initial cloud read finishes.
- Include pantry and all remaining state fields in synchronization dependencies.
- Add a validated server function for pantry-item recognition and reuse the existing food database before making an AI request.
- Update meal-plan input with age, gender, height, weight, activity, and calculated BMI/category.
- Replace the unavailable planner model and consume generation through a streaming call before returning structured data.
- Surface Lovable AI’s real billing, policy, rate-limit, configuration, and service messages instead of hiding failures.

## Verification

- Check signed-in restoration with a persisted cloud profile and verify onboarding is skipped.
- Check that valid and invalid pantry items produce the correct result.
- Invoke the meal planner through the real app endpoint and confirm a structured plan is returned.
- Verify the About page and planner at phone and desktop widths.
- Confirm the final preview build has no errors.
