# Exact Screenshot

Implement exactly the screenshot and nothing else

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/9477163e-37da-4ed7-b636-b83298310f16).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Included images

The 14 original book photos are committed in `src/assets/book/`, and the supplied bakery logo is in `src/assets/branding/`. The website imports these files directly, so Vite includes them in standalone deployments without relying on Lovable image URLs. Existing `.asset.json` files are retained only as provenance and are no longer used by the website.
