// Пиксельные иконки 8x8, нарисованные строками.
const TGpadIcon = (() => {
  const ART = {
    plane: '......##|....####|..###.##|###..##.|.##.###.|..#####.|...###..|....#...',
    add:   '........|...##...|...##...|.######.|.######.|...##...|...##...|........',
    del:   '........|.##..##.|..####..|...##...|...##...|..####..|.##..##.|........',
    edit:  '.....##.|....####|...###.#|..#.##..|.#.##...|#.##....|###.....|##......',
    up:    '........|...##...|..####..|.######.|...##...|...##...|...##...|........',
    down:  '........|...##...|...##...|...##...|.######.|..####..|...##...|........',
    fold:  '........|........|........|........|........|.######.|.######.|........',
  };
  return (name) => {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 8 8');
    svg.setAttribute('aria-hidden', 'true');
    svg.classList.add('logo');
    let d = '';
    ART[name].split('|').forEach((line, y) =>
      [...line].forEach((c, x) => { if (c === '#') d += `M${x} ${y}h1v1h-1z`; }));
    const path = document.createElementNS(NS, 'path');
    path.setAttribute('d', d);
    svg.append(path);
    return svg;
  };
})();
