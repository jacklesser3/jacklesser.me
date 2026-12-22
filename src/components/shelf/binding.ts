import { BOOKS, type BookInfo } from "./booksData";

export function drawBinding(canvas: HTMLCanvasElement, book: BookInfo) {
  const index = BOOKS.findIndex(item => item.id === book.id);
  canvas.width = 600;
  canvas.height = 900;
  const c = canvas.getContext("2d")!;
  c.fillStyle = book.cloth;
  c.fillRect(0, 0, 600, 900);
  const light = c.createLinearGradient(0, 0, 600, 0);
  for (const [x, color] of [
    [0,"#03000080"], [.024,"#ffffff0f"], [.044,"#08000095"], [.053,"#ffffff18"],
    [.09,"#00000035"], [.56,"#00000008"], [.98,"#00000030"], [1,"#00000080"],
  ] as const) light.addColorStop(x, color);
  c.fillStyle = light;
  c.fillRect(0, 0, 600, 900);

  const gold = c.createLinearGradient(0, 0, 600, 800);
  ["#bb853b","#ffe9a3","#cc9541","#fff1bc","#dbab5f","#ffe59c"].forEach((color,i) =>
    gold.addColorStop(i / 5, color));
  c.fillStyle = c.strokeStyle = gold;
  c.shadowColor = "#160800e6";
  c.shadowOffsetY = 2;
  c.shadowBlur = 2;
  stampCover(c, book, index);

  // Fine, repeatable variation in the leather and the stamped foil.
  const pixels = c.getImageData(0,0,600,900);
  let seed = index + 21;
  for (let i = 0; i < pixels.data.length; i += 4) {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
    const grain = (seed / 4294967296 - .5) * 24;
    for (let j = i; j < i+3; j++) pixels.data[j] += grain;
  }
  c.putImageData(pixels,0,0);
}

// Reuse the exact same outlines for the color artwork and foil finish.
export function stampCover(c: CanvasRenderingContext2D, book: BookInfo, index: number) {
  c.lineWidth = 4;
  c.strokeRect(55, 38, 510, 824);
  c.lineWidth = 1.5;
  c.strokeRect(64, 47, 492, 806);
  for (const x of [64,556]) for (const y of [47,853]) {
    c.save();
    c.translate(x,y);
    c.scale(x === 64 ? 1 : -1,y === 47 ? 1 : -1);
    c.beginPath();
    c.arc(0,0,47,0,Math.PI/2);
    c.stroke();
    c.rotate(Math.PI/4);
    c.fillRect(19,-3,37,6);
    c.restore();
  }
  c.textAlign = "center";
  c.font = "22px Georgia, serif";
  c.fillText("T I M E L E S S",310,140);
  c.font = "18px Georgia, serif";
  c.fillText("V O L .   " + String(index + 1).padStart(2,"0"),310,184);

  let lines: string[] = [];
  let size = 68;
  for (; size >= 36; size -= 2) {
    c.font = size + "px Georgia, serif";
    lines = [""];
    for (const word of book.title.split(" ")) {
      const line = (lines[lines.length - 1] + " " + word).trim();
      if (c.measureText(line).width > 444) lines.push(word);
      else lines[lines.length - 1] = line;
    }
    if (lines.length * size <= 208 && lines.every(line => c.measureText(line).width <= 444)) break;
  }
  c.textBaseline = "middle";
  lines.forEach((line,i) => c.fillText(line,310,340+(i-(lines.length-1)/2)*size*1.13));

  c.save();
  c.translate(310,594);
  for (const radius of [100,106]) {
    c.beginPath();
    c.arc(0,0,radius,0,2*Math.PI);
    c.stroke();
  }
  c.translate(-99,-99);
  c.scale(1.98,1.98);
  c.lineWidth = 2.4;
  c.lineCap = c.lineJoin = "round";
  c.stroke(new Path2D(engravings[book.id]));
  c.restore();
  c.font = "27px Georgia, serif";
  c.fillText(book.source?.speaker ?? "J A C K   L E S S E R",310,book.source ? 755 : 777,432);
  if (book.source) {
    c.font = "21px Georgia, serif";
    c.fillText(book.source.show,310,797,425);
  }
}

// Original line drawings on a common 100-unit engraving grid.
const engravings: Record<string, string> = {
  naval: "M14 67L86 33 M50 51L37 74H63Z M24 61A10 10 0 1 0 23 61 M14 80H86",
  "dr-k": "M50 77Q21 54 50 15Q79 54 50 77Z M50 77Q17 78 15 35Q39 39 50 77Q61 39 85 35Q83 78 50 77Z M12 65Q50 95 88 65 M50 41V75",
  goggins: "M9 70L37 28L55 56L68 38L92 70H9 M26 45L37 39L45 42 M44 70L58 51 M37 28V13L54 18L37 22",
  hermes: "M29 20C-15 106 115 106 71 20L57 25C88 83 12 83 43 25Z M28 38L30 35 M25 51V54 M35 65L38 68 M72 38L70 35 M75 51V54 M65 65L62 68",
  gilbert: "M14 34H86V76H14Z M14 34L50 59L86 34 M14 76L39 52 M86 76L61 52 M26 34L50 16L74 34",
  kobe: "M50 13A37 37 0 1 0 50.1 13 M13 50H87 M50 13V87 M24 24Q50 50 24 76 M76 24Q50 50 76 76",
  "this-is-water": "M12 39Q40 14 65 39Q40 64 12 39 M65 39L80 54V24Z M28 37H30 M9 65Q19 56 30 65T51 65T72 65T93 65 M18 76Q28 67 39 76T60 76T81 76",
  "ben-francis": "M12 56V44 M19 35V65 M27 29V71 M73 29V71 M81 35V65 M88 44V56 M27 47H73V53H27 M43 22H57 M43 78H57",
  "make-your-bed": "M44 25A6 6 0 1 1 56 25 M20 68Q30 61 30 44C30 15 70 15 70 44Q70 61 80 68Z M41 72Q50 88 59 72 M28 60H72 M15 35L21 39 M85 35L79 39",
  slowmaxxing: "M23 14H77 M23 86H77 M29 18C29 50 71 50 71 82H29C29 50 71 50 71 18Z M36 32H64 M36 80L50 70L64 80 M50 53V57 M50 62V64",
  "freedom-both-ways": "M37 63L63 37 M33 53L23 63A11 11 0 0 0 39 79L56 62Q62 55 56 48 M67 47L77 37A11 11 0 0 0 61 21L44 38Q38 45 44 52 M28 32L18 22 M72 68L82 78",
  "ai-freedom-or-control": "M24 24H76V76H24Z M36 36H64V64H36Z M36 12V24 M50 12V24 M64 12V24 M36 76V88 M50 76V88 M64 76V88 M12 36H24 M12 50H24 M12 64H24 M76 36H88 M76 50H88 M76 64H88",
  "bunny-hop": "M31 48C8 4 36 0 45 43H55C64 0 92 4 69 48C95 93 5 93 31 48Z M39 58V60 M61 58V60 M46 66H54L50 70Z",
  "guided-breathing": "M13 39H62C84 39 79 11 63 21 M9 50H78C94 50 92 29 83 34 M16 61H59C82 61 74 89 58 78 M23 28H44",
  "diaphragmatic-breathing": "M46 14V42L31 56 M54 14V42L69 56 M41 34C23 17 3 87 26 78L41 72Q45 70 45 59 M59 34C77 17 97 87 74 78L59 72Q55 70 55 59",
  "great-regulation": "M50 18V82 M20 30H80 M34 82H66 M20 30L8 58H32Z M80 30L68 58H92Z M8 58Q20 76 32 58 M68 58Q80 76 92 58",
  "into-the-woods": "M50 10L31 39H40L24 63H76L60 39H69Z M50 63V85 M24 39L9 72H34 M76 39L91 72H66 M24 72V80 M76 72V80",
  "stacking-skills": "M10 35L50 16L90 35L50 54Z M10 50L50 69L90 50 M10 65L50 84L90 65",
  "creativity-constraints": "M20 20H80V80H20Z M50 8L92 50L50 92L8 50Z M50 30L70 50L50 70L30 50Z",
};
