
# NutriWise Web App

Port the Flutter NutriWise app to this React/TanStack Start project, styled to match the three uploaded mockups (Daily Nutrition dashboard, Daily Meal tracker, Settings). Local-only first (localStorage) — no backend needed unless you want sync.

## Pages & routes
- `/` — Onboarding (name, age, gender, height, weight, activity, goal). Redirects to `/home` once completed.
- `/home` — Daily Nutrition dashboard (matches `n3.png`): daily overview cards (Calories / Protein / Carbs / Fat with progress bars), Deficiencies Today, Recommended For You carousel, Foods Eaten Today, Health Score footer.
- `/meals` — Daily Meal (matches `n.png`): search bar, Add a Meal CTA, meal-type chips (Breakfast/Lunch/Evening/Dinner), Recently Consumed grouped by Today/Yesterday, totals footer.
- `/insights` — Nutritional Insights (simple charts of last 7 days using recharts).
- `/settings` — Settings (matches `n2.png`): Diet Preference, Calorie Goal, Units, Theme, Notifications, Profile, Privacy, About, Log Out.

Shared layout: NutriWise header with day-streak chip + settings icon, tab bar (Daily Nutrition / Daily Meal / Nutritional Insights), bottom nav on mobile.

## Design system (in `src/styles.css`)
- Primary green `#2E7D32` + light green tints; accent colors blue/orange/purple for macros; red for deficiencies.
- Fonts: Fredoka (display, "NutriWise" wordmark) + Poppins (body), loaded via `<link>` in `__root.tsx`.
- Card style: rounded-3xl, subtle border, soft shadow; pill chips for meal types.

## State & persistence
- React Context `AppStateProvider` mirroring the Dart `AppState`: user profile, logged foods (with date), water glasses, diet preference, calorie goal override, theme.
- Persist to `localStorage`; reset daily logs when date changes.
- Calorie/macro math: Mifflin-St Jeor BMR × activity multiplier ± 500 for goal; macros 25/50/25.

## Food database
- Static `src/data/foods.ts` seeded with the Indian foods from the Flutter list (Aloo Sabzi, Paneer Bhurji, Moong Dal, Chapati, Rice, Dosa, Guava, etc.) — each with serving, kcal, protein, carbs, fat. Easy to extend.
- Food search modal (Dialog) filters by name.

## Components
`Header`, `TabBar`, `BottomNav`, `MacroCard`, `DeficiencyChip`, `RecommendedCard`, `FoodRow`, `MealCard`, `OnboardingForm`, `FoodSearchDialog`, `SettingsRow`.

## Out of scope (ask later)
- Cloud sync / multi-device (would need Lovable Cloud auth)
- Real nutrition API
- Push notifications

## Technical notes
- No backend; pure client. Skip Lovable Cloud unless you want logins/sync.
- Use `recharts` (already in shadcn chart) for insights.
- Charts and food list grouping handled with date-fns.
