import { facesOf, frontDepth, project } from './isometric';

describe('isometric projection', () => {
  it('moves up and right along the first axis, down and right across it', () => {
    expect(project({ x: 0, y: 0 }, { along: 10 })).toEqual({ x: 10, y: -5 });
    expect(project({ x: 0, y: 0 }, { across: 10 })).toEqual({ x: 10, y: 5 });
  });

  it('finds the front corner of the boxes on the ground', () => {
    const ground = { along: 10, across: 10, height: 5 };
    const roof = { along: 90, across: 90, height: 5, offset: { up: 5 } };
    expect(frontDepth([ground, roof])).toBe(10);
  });

  it('shares the front edge between the two visible sides', () => {
    const { left, right } = facesOf({ x: 0, y: 0 }, { along: 10, across: 10, height: 20 });
    expect(left.split(' ')[1]).toBe(right.split(' ')[0]);
    expect(left.split(' ')[2]).toBe(right.split(' ')[3]);
  });
});
