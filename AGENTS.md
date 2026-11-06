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

- Keep premium plan presentation in `src/lib/plans.ts`; preserve persisted tier IDs so renaming a plan never revokes existing grants.
- Resolve premium access from the authenticated tier RPC and ignore stale session responses; client metadata is not an entitlement source.
- Recitation uploads use an authenticated, entitlement-checked streaming server route; word-match feedback is practice support, never a tajweed assessment.
