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

## Project rules
- Recipe content lives only in `src/data/book.json`, generated verbatim from the uploaded DOCX; UI reads it via `src/data/book.ts` helpers — never hand-edit quantities or methods in components (source-of-truth fidelity).
- Photos are only those extracted from the DOCX; import the committed images in `src/assets/book/` so standalone GitHub builds include them — no generated food/chef imagery.
- Share the uploaded bakery logo through `BakeryLogo` with a bundled import from `src/assets/branding/`; keep the resized favicon in `public/` so branding works on independent deployments.
- Public catalogue, menu, enquiry, account, and order data uses Lovable Cloud through TanStack server functions; keep public reads narrowly scoped and all customer/admin data behind server-side checks.
- Protected customer and administrator pages live under the integration-managed `_authenticated` layout; administrator privileges use the separate role table and server-side role checks.
- After making and verifying changes in this repository, automatically commit and push them to `main` so GitHub and Lovable stay up to date (never rewrite pushed git history).
