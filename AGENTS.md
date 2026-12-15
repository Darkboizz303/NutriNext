<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Route feedback submissions to the separate admin site's existing `inquiries` inbox through its public insert API; keep nutrition-tracker data client-only so reviews appear without changing the admin page.

- Reviews are saved in the Cloud `reviews` table (server-only, RLS no policies) and still forwarded to the external inquiries inbox; users are identified per device by a localStorage review token so guests get replies too.
- Admin ban/unban authorization is enforced in server functions: only the configured main-admin email may manage admin accounts; other admins may manage only non-admin accounts.
