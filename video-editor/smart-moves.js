// What the AI director may advise. The server offers this list to the AI; the page knows how each one is done (live-ai.js).
// clip: it is for the clip of one picture. ask: it takes something away, so it is never done together with the others.
export const MOVES = {
  light: { name: 'Liwanagan ang clip', clip: true, help: 'the clip is too dark' },
  colour: { name: 'Ayusin ang kulay', clip: true, help: 'dull colours or a colour cast' },
  sharp: { name: 'Patalasin', clip: true, help: 'soft or slightly blurred picture' },
  push: { name: 'Dahan-dahang palapit', clip: true, help: 'a still shot of something interesting that needs life' },
  punch: { name: 'Biglang palapit', clip: true, help: 'a surprise or a strong reaction' },
  pull: { name: 'Dahan-dahang palayo', clip: true, help: 'reveals a place or ends a part' },
  blur: { name: 'Palabuin ang likod ng tao', clip: true, person: true, help: 'one clear person before a messy background' },
  follow: { name: 'Sundan ang tao', clip: true, person: true, help: 'a person who is cut off or far from the middle' },
  slow: { name: 'Bagalan ang clip', clip: true, help: 'a beautiful or exciting movement that passes too quickly' },
  fast: { name: 'Bilisan ang clip', clip: true, help: 'a long boring stretch' },
  drop: { name: 'Alisin ang clip', clip: true, ask: true, help: 'an empty, very blurred or repeated picture that adds nothing' },
  join: { name: 'Lagyan ng malambot na transition', help: 'clips of different places follow each other' },
  cinema: { name: 'Itim na guhit na pang-sine', help: 'wide views or drama' },
  vignette: { name: 'Madilim na gilid', help: 'the eye should go to the middle' },
  music: { name: 'Lagyan ng musika', help: 'only when the facts say there is no music' },
};
export const MARKS = [['hook', 'Simula'], ['picture', 'Larawan'], ['pace', 'Galaw'], ['story', 'Kuwento']];
