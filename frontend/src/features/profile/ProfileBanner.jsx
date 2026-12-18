import { useState } from "react";

/*
 * Gradient is always the base; the photo is absolutely positioned on top so
 * its intrinsic height never stretches the grid row. No text sits on the
 * banner. If that changes, add a dark scrim for contrast.
 */
function ProfileBanner({ src }) {
  const [failedSrc, setFailedSrc] = useState(null);
  const showImage = Boolean(src) && src !== failedSrc;

  return (
    <div
      aria-hidden="true"
      className="relative size-full overflow-hidden rounded-md border border-border bg-linear-to-br from-profile-accent/60 to-profile-accent/10"
    >
      {showImage && (
        <img
          src={src}
          alt=""
          className="absolute inset-0 size-full object-cover"
          onError={() => setFailedSrc(src)}
        />
      )}
    </div>
  );
}

export default ProfileBanner;
