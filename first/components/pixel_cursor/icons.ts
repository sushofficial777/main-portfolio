// Pixel-art icons as SVG strings.
// Every pixel uses fill="currentColor", so all icons follow ONE color:
// set `--icon-color` in CSS and every icon changes.
//
// Draw an icon with '#' (pixel on) and '.' (pixel off).

const toSvg = (grid: string[]): string => {
    const w = Math.max(...grid.map((r) => r.length))
    const h = grid.length
    let rects = ''
  
    // merge horizontal runs of '#' into one <rect> each
    grid.forEach((row, y) => {
      let x = 0
      while (x < row.length) {
        if (row[x] === '#') {
          const start = x
          while (row[x] === '#') x++
          rects += `<rect x="${start}" y="${y}" width="${x - start}" height="1"/>`
        } else {
          x++
        }
      }
    })
  
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" fill="currentColor" shape-rendering="crispEdges">${rects}</svg>`
  }
  
  /* ---------- tech-themed ---------- */
  
  // React → component blocks
  export const reactIcon = toSvg([
    '#####.#####',
    '#...#.#...#',
    '#...#.#...#',
    '#####.#####',
    '...........',
    '#####.#####',
    '#...#.#...#',
    '#...#.#...#',
    '#####.#####',
  ])
  
  // Next.js → fast-forward chevrons
  export const nextIcon = toSvg([
    '##....##....',
    '.##....##...',
    '..##....##..',
    '...##....##.',
    '....##....##',
    '....##....##',
    '...##....##.',
    '..##....##..',
    '.##....##...',
    '##....##....',
  ])
  
  // Flutter → butterfly
  export const flutterIcon = toSvg([
    '....#..#....',
    '##...##...##',
    '####.##.####',
    '####.##.####',
    '###..##..###',
    '.##..##..##.',
    '###..##..###',
    '####.##.####',
    '.##..##..##.',
    '.....##.....',
  ])
  
  // Express → lightning bolt (fast server)
  export const expressIcon = toSvg([
    '......###...',
    '.....###....',
    '....###.....',
    '...###......',
    '..########..',
    '...######...',
    '.....###....',
    '....###.....',
    '...###......',
    '..###.......',
    '..##........',
    '..#.........',
  ])
  
  // GSAP → bouncing ball with motion trail
  export const gsapIcon = toSvg([
    '.........##.',
    '........####',
    '........####',
    '.....#...##.',
    '...#........',
    '.#..........',
    '#...........',
    '............',
    '############',
  ])
  
  // Terminal  >_
  export const terminalIcon = toSvg([
    '############',
    '############',
    '#..........#',
    '#.#........#',
    '#..#.......#',
    '#...#......#',
    '#..#.......#',
    '#.#..#####.#',
    '#..........#',
    '############',
  ])
  
  // Server rack
  export const serverIcon = toSvg([
    '############',
    '#.##.......#',
    '############',
    '............',
    '############',
    '#.##.......#',
    '############',
    '............',
    '############',
    '#.##.......#',
    '############',
  ])
  
  /* ---------- funky extras ---------- */
  
  export const heartIcon = toSvg([
    '.##...##.',
    '####.####',
    '#########',
    '#########',
    '.#######.',
    '..#####..',
    '...###...',
    '....#....',
  ])
  
  export const starIcon = toSvg([
    '.....#.....',
    '....###....',
    '....###....',
    '###########',
    '.#########.',
    '..#######..',
    '..###.###..',
    '.##.....##.',
    '.#.......#.',
  ])
  
  export const smileyIcon = toSvg([
    '..######..',
    '.#......#.',
    '#..#..#..#',
    '#..#..#..#',
    '#........#',
    '#.#....#.#',
    '#..####..#',
    '.#......#.',
    '..######..',
  ])

  // </> code mark
  export const codeIcon = toSvg([
    '..#.......#.......#..',
    '.#.......#.......#...',
    '#.......#.......#....',
    '.#.....#.......#.....',
    '..#...#.......#......',
    '...#.#.......#.......',
    '...#.#.......#.......',
    '..#...#.......#......',
    '.#.....#.......#.....',
    '#.......#.......#....',
    '.#.......#.......#...',
    '..#.......#.......#..',
  ])
  
  /* ---------- the array ---------- */
  
  export const pixelIcons: string[] = [
    reactIcon,
    nextIcon,
    flutterIcon,
    expressIcon,
    // gsapIcon,
    terminalIcon,
    serverIcon,
    heartIcon,
    starIcon,
    smileyIcon,
    codeIcon,
  ]
  
  export default pixelIcons