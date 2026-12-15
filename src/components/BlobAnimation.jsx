import { forwardRef } from 'react';

const BlobAnimation = forwardRef(function BlobAnimation(props, ref) {
  return (
    <iframe
      ref={ref}
      src="/blob-animation.html"
      title="Blob animation"
      width="360"
      height="360"
      style={{ border: 0 }}
      {...props}
    />
  );
});

export default BlobAnimation;