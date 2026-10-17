# Third-party sports media policy

## Decision

WinAlyze release builds must not download or render remote sports-provider images unless a
separate, verifiable licence explicitly covers the relevant asset. This includes club and league
logos and player, coach, and referee photos.

The current SportMonks subscription is a data source; it is not being treated as proof of image or
logo rights. This policy is a technical risk control, not a legal opinion or proof of ownership.
Reference reviewed: [SportMonks Terms of Service](https://www.sportmonks.com/terms-of-service/).

## Verified production data surface

On 2026-08-26, a read-only sample of up to 200 non-null values per production table found:

| Table       | Media field  | Observed remote host                            |
| ----------- | ------------ | ----------------------------------------------- |
| `teams`     | `logo`       | `cdn.sportmonks.com`                            |
| `leagues`   | `logo`       | `cdn.sportmonks.com`                            |
| `players`   | `image_path` | `cdn.sportmonks.com`                            |
| `countries` | `flag_image` | `cdn.sportmonks.com` (plus four non-URL values) |
| `referees`  | `image_path` | `cdn.sportmonks.com`                            |
| `coaches`   | `image_path` | `cdn.sportmonks.com`                            |

This is evidence about the sampled production state, not a guarantee about every future row.
Therefore enforcement is applied at the rendering boundary rather than only to the currently
observed hostname.

## Runtime enforcement

- Application image rendering is routed through
  `src/shared/components/SafeImage.tsx`.
- In development builds, the existing remote media remains available for local diagnostics.
- In release builds, an HTTPS remote image is loaded only when it matches the explicit policy in
  `src/shared/media/rightsSafeRemoteMedia.ts`.
- Approved hosts are limited to WinAlyze-controlled web hosts. Existing externally hosted
  WinAlyze UI images are approved by exact URL, not by trusting the whole hosting domain.
- Other remote sources, including SportMonks and generic avatar generators, render as a neutral
  placeholder and are not prefetched.
- Remote SVG rendering cannot bypass the same boundary.

Automated guard tests fail if application code imports `expo-image` directly, introduces `SvgUri`,
or uses a direct React Native remote image source.

## Release consequences

1. Android/iOS build `1.0.1 (26)` predates this policy and must not be promoted to production.
2. New Android and iOS release artifacts are required.
3. Store screenshots must be regenerated from a new release build; the existing screenshots show
   third-party sports marks and must not be uploaded.
4. App Store Connect content-rights declarations must still account for licensed third-party
   sports data. Removing images does not turn third-party data into first-party content.
5. If verified media licences are obtained later, each additional source must be documented and
   explicitly approved in the policy rather than enabling a broad hostname bypass.
