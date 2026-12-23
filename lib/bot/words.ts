// Everyday words the computer knows, commonest first within each line
export const WORDS = `apple animal arrow autumn anchor actor album alarm almond angel ankle answer april arch atlas attic award axe aloe amber avocado airport ant arm art atom
ball banana beach bread bridge brother basket bottle butter button bicycle blanket bucket branch breeze brick bubble bamboo badge bakery beetle bell bench bird blossom boat bone book box brain bus biryani
cat chair cloud candle camera carrot castle cheese cherry chocolate circle circus coffee cookie copper corner cotton cousin cricket crystal curtain cactus camel canoe carpet cave clock coat comet compass coral cow crab crown cup carnival
dog door dance desert diamond dinner doctor dolphin dragon dream drum duck dust daisy deer desk dinosaur domino donkey dawn deck den dice dish doll dolphin dome dough dune
egg elephant engine evening earth eagle echo eclipse elbow emerald envelope equator eraser exam eye ear east edge elm ember empire enemy energy exit
fish flower forest friend family farmer feather festival finger fire flag flute football fountain fox frog fruit falcon ferry field fig film flame flour fog fork fossil frost funnel fur
garden guitar giant ginger giraffe glass globe glove goat gold grape grass gravel green guest gate gem ghost gift glue goal goose grain gravy gum gym galaxy
house hammer happy harbour hat heart helmet hill honey horse hospital hotel hour hunter hair hall hand harp hawk hazel hedge heron hippo hive hook horn hut
ice island igloo image inch ink insect iron ivory ivy idea idol inbox index infant inn iris item
jacket jungle jam jar jelly jewel jigsaw joker journey judge juice jump jug jaguar jasmine jaw jazz jeans jet job joke joy
king kitchen kite kitten knife knight kangaroo kettle key keyboard kick kid kidney kiwi knee knot koala karma kayak kebab keel kiosk
lamp lemon letter library lion lizard ladder lake lantern leaf leather lens light lily lime lobster locket lunch lace lava lawn lemonade leopard lever lip lock log lotus luck
moon mountain market mirror monkey mango map maple marble mask melon metal milk mint money morning mouse music muffin magic magnet mammoth mat maze meadow medal moss moth mud mug monsoon
night nest needle nature neck necklace nephew net news noodle north nose notebook novel number nurse nut nail name napkin navy nectar neon nickel ninja noon nutmeg nylon
orange ocean office onion orbit orchid otter oven owl oyster oak oar oasis oat octopus oil olive opal opera orca ostrich outfit oval oxygen
pencil paper parrot peach pepper piano picture pillow pirate planet pocket potato pumpkin puppy puzzle pyramid pajama palace palm pan panda park path pea peacock pear pebble penguin pie pig pine pipe pizza plum poem pond popcorn
queen quiet quilt quiz quail quartz question quay quest queue quick quill
river rabbit rainbow ring road robot rocket roof rope rose ruler radio radish raft rain ranch raven reef ribbon rice riddle rink robe rock root rug ruby rust
sun school star snow spoon spider silver singer sister smoke soap sofa spring square stone storm summer sugar sweater sword salad salt samosa sand scarf sea seal seed shadow shark sheep shell ship shoe shrimp skull sky sled snail snake sock song soup squid squirrel stairs stew swan
table tiger train tree tent thunder ticket tomato tower towel trumpet tunnel turtle taxi tea teacher temple tennis thread throne thumb toast toe tongue tooth torch toy tractor treasure triangle truck trunk tulip tuna turkey turnip twig
umbrella uncle uniform unicorn universe urchin utensil upset urn union unit update user usher
village violin valley vase velvet vegetable volcano vulture vacuum van vanilla vapor vault vein vest veto vine vinegar violet visitor voice vowel voyage
water window winter wagon walnut watch whale wheel whisper whistle wolf wood wool worm wizard wall wand wasp wave wax web week well whisker wind wing witch word wreath wrist
xylem xenon xylophone xerox
yellow yard yacht yak yam yarn year yeast yoga yogurt yolk youth yoyo yawn
zebra zipper zoo zero zone zigzag zinc zeal zen zest zombie zoom`.split(/\s+/);

const HARD = "xyqzjkvw";
// strength is how much of the list it can think of, and whether it hunts for nasty last letters
export function chainWord(need: string, used: string[], level: number): string | null {
  const all = WORDS.filter((w) => (!need || w[0] === need) && !used.includes(w));
  if (!all.length || Math.random() < [0, 0.09, 0.03, 0][level]) return null;
  if (level < 3) return all[Math.floor(Math.random() * Math.ceil(all.length * (level === 1 ? 0.4 : 0.8)))];
  const left = (w: string) => WORDS.filter((x) => x[0] === w.at(-1) && x !== w && !used.includes(x)).length - (HARD.includes(w.at(-1)!) ? 15 : 0);
  return all.reduce((a, b) => (left(b) + Math.random() * 6 < left(a) ? b : a));
}

export function hangLetter(shown: (string | null)[], tried: string[], level: number): string {
  const free = [..."ETAOINSRHLDCUMFPGWYBVKXJQZ"].filter((l) => !tried.includes(l));
  if (level === 1) return free[Math.floor(Math.random() * Math.min(free.length, 4))];
  const fits = level < 3 && Math.random() < 0.45 ? [] : WORDS.filter((w) => w.length === shown.length && [...w.toUpperCase()].every((l, i) => (shown[i] ? l === shown[i] : !tried.includes(l))));
  return fits.length ? free.reduce((a, b) => { const n = (l: string) => fits.filter((w) => w.toUpperCase().includes(l)).length; return n(b) > n(a) ? b : a; }) : free[0];
}
export const knows = (level: number) => Math.random() < [0, 0.4, 0.65, 0.88][level];
