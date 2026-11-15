const inches = (value: number) => value * 0.0254;

// Owner measurements for the open closet shelf. Its absolute height is still
// photo-estimated; the shelf depth and clear opening above it are measured.
export const alcoveShelf = {
  depth: inches(12),
  top: 1.8025,
  thickness: 0.045,
  clearHeight: inches(12),
};

export const alcoveOpeningTop = alcoveShelf.top + alcoveShelf.clearHeight;
