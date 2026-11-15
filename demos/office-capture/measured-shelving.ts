const inches = (value: number) => value * 0.0254;

// Owner measurements: 6 ft wide, 8 ft high, 13.5 in lower depth,
// 11.75 in upper depth, and 16 in clear height in the lowest open bay.
// The upper bay clearances are provisional: the photos show them decreasing.
export const shelving = {
  width: inches(72),
  height: inches(96),
  lowerDepth: inches(13.5),
  upperDepth: inches(11.75),
  lowerHeight: 1.082, // RoomPlan measurement; owner did not measure this split.
  clearHeights: [16, 13, 11].map(inches),
  boardThickness: 0.025,
};

export const upperHeight = shelving.height - shelving.lowerHeight;

let previousShelfTop = 0.015;
export const shelfBoardCenters = shelving.clearHeights.map((clearHeight) => {
  const center = previousShelfTop + clearHeight + shelving.boardThickness / 2;
  previousShelfTop = center + shelving.boardThickness / 2;
  return center;
});

const boardHalf = shelving.boardThickness / 2;
export const openBaySpans: Array<[number, number]> = shelfBoardCenters.map((center, index) => [
  index === 0 ? 0.015 : shelfBoardCenters[index - 1] + boardHalf,
  center - boardHalf,
]);
openBaySpans.push([shelfBoardCenters.at(-1)! + boardHalf, upperHeight - 0.015]);
