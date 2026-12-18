import type { Grade, MarkPoint, Question } from "../types";

/**
 * EXTRA QUESTIONS: brings every topic up to 15 questions
 * -------------------------------------------------------
 * Each of the 27 topics already has 3 multiple-choice questions (curriculum.ts)
 * and one fill in the blank, short and long answer (written-questions.ts).
 * This file adds 9 more per topic: 5 multiple choice, 2 fill in the blank and
 * 2 short answers, so a 15-question quiz or Arena round never repeats.
 *
 * Same review rules as the other banks: exactly one correct option, an
 * explanation, a hint, correct grade/subject/topic tags, difficulty core or hard.
 * `answerIndex` is 0-based. Written answers are marked by src/lib/questions.ts.
 */

type Subject = "math" | "science" | "english";
type Difficulty = "core" | "hard";

/**
 * Options are written with the correct answer wherever it reads naturally.
 * Quizzes show options in stored order, so this moves the correct one to A, B,
 * C, D in turn (by swapping two options) to keep "always pick B" from working.
 */
let nextSlot = 0;
function placeAnswer(options: string[], answerIndex: number): { options: string[]; answerIndex: number } {
  const slot = nextSlot++ % options.length;
  const placed = [...options];
  [placed[slot], placed[answerIndex]] = [placed[answerIndex], placed[slot]];
  return { options: placed, answerIndex: slot };
}

function topic(grade: Grade, subjectId: Subject, name: string, code: string) {
  const base = (n: string) => ({ id: `x${grade}-${code}-${n}`, grade, subjectId, topic: name });
  return {
    mcq: (n: string, prompt: string, options: string[], answerIndex: number, explanation: string, hint: string, difficulty: Difficulty = "core"): Question => ({
      ...base(n), type: "mcq", prompt, ...placeAnswer(options, answerIndex), explanation, hint, difficulty,
    }),
    blank: (n: string, prompt: string, accept: string[], explanation: string, hint: string, exact?: boolean): Question => ({
      ...base(n), type: "blank", prompt, accept, exact, explanation, hint, difficulty: "core",
    }),
    short: (n: string, prompt: string, accept: string[], explanation: string, hint: string, extra: { points?: MarkPoint[]; minPoints?: number; modelAnswer?: string } = {}): Question => ({
      ...base(n), type: "short", prompt, accept: extra.points ? undefined : accept, ...extra, explanation, hint, difficulty: "core",
    }),
  };
}

const p = (label: string, ...any: string[]): MarkPoint => ({ label, any });

/* ---------------------------------- GRADE 5 --------------------------------- */

const g5mf = topic(5, "math", "Fractions", "mf");
const g5mm = topic(5, "math", "Multiplication & division", "mm");
const g5ma = topic(5, "math", "Area & perimeter", "ma");
const g5sp = topic(5, "science", "Plants", "sp");
const g5sw = topic(5, "science", "Water cycle", "sw");
const g5sf = topic(5, "science", "Forces & magnets", "sf");
const g5ep = topic(5, "english", "Punctuation", "ep");
const g5er = topic(5, "english", "Reading detective", "er");
const g5ed = topic(5, "english", "Descriptive writing", "ed");

const GRADE_5: Question[] = [
  // Mathematics · Fractions
  g5mf.mcq("m1", "What is 1/2 of 10?", ["2", "5", "8", "20"], 1, "Half of 10 means 10 shared into 2 equal groups: 10 ÷ 2 = 5.", "Halving means dividing by 2."),
  g5mf.mcq("m2", "Which fraction is the smallest?", ["1/2", "1/3", "1/10", "1/5"], 2, "All have 1 on top. The bigger the bottom number, the smaller each piece, so 1/10 is smallest.", "More pieces means smaller pieces."),
  g5mf.mcq("m3", "What is 3/6 in its simplest form?", ["1/3", "3/2", "1/2", "2/3"], 2, "Divide the top and bottom by 3: 3/6 = 1/2.", "Find a number that divides both 3 and 6."),
  g5mf.mcq("m4", "A cake is cut into 8 equal pieces and 3 are eaten. What fraction is left?", ["3/8", "5/8", "5/3", "8/5"], 1, "8 − 3 = 5 pieces are left out of 8, so 5/8 is left.", "Count the pieces that were not eaten."),
  g5mf.mcq("m5", "What is 1/4 of 20?", ["4", "5", "10", "80"], 1, "A quarter means dividing by 4: 20 ÷ 4 = 5.", "Share 20 into 4 equal groups.", "hard"),
  g5mf.blank("b1", "2/4 = 1/____", ["2"], "Divide the top and bottom of 2/4 by 2 to get 1/2.", "Halve the top and the bottom."),
  g5mf.blank("b2", "1/3 + 1/3 = ____/3", ["2"], "The bottom numbers match, so add the tops: 1 + 1 = 2, giving 2/3.", "Only add the top numbers."),
  g5mf.short("s1", "What is 1/3 of 12?", ["4", "four"], "One third means dividing by 3: 12 ÷ 3 = 4.", "Share 12 into 3 equal groups."),
  g5mf.short("s2", "Write a fraction that is equivalent to 1/3.", ["2/6", "3/9", "4/12", "5/15", "6/18", "10/30"], "Multiply the top and bottom by the same number, e.g. 1/3 = 2/6.", "Multiply the top and bottom by 2."),

  // Mathematics · Multiplication & division
  g5mm.mcq("m1", "What is 9 × 4?", ["36", "32", "45", "13"], 0, "9 × 4 = 36. You can double 9 to get 18, then double again to get 36.", "Double, then double again."),
  g5mm.mcq("m2", "What is 56 ÷ 7?", ["7", "9", "8", "6"], 2, "7 × 8 = 56, so 56 ÷ 7 = 8.", "Which number times 7 makes 56?"),
  g5mm.mcq("m3", "Which number sentence matches '3 bags with 5 apples in each'?", ["3 + 5", "3 × 5", "5 − 3", "5 ÷ 3"], 1, "Equal groups mean multiplication: 3 groups of 5 is 3 × 5 = 15.", "Equal groups → multiply."),
  g5mm.mcq("m4", "What is 25 ÷ 4?", ["6 remainder 1", "5 remainder 5", "6", "7 remainder 3"], 0, "4 × 6 = 24, and 25 − 24 = 1, so the answer is 6 remainder 1.", "Find the biggest multiple of 4 that fits in 25.", "hard"),
  g5mm.mcq("m5", "What is 12 × 10?", ["1210", "120", "22", "12"], 1, "Multiplying by 10 moves every digit one place to the left: 12 × 10 = 120.", "Multiplying by 10 adds a zero for whole numbers."),
  g5mm.blank("b1", "8 × 9 = ____", ["72"], "8 × 9 = 72. Check: 8 × 10 = 80, take away one 8 to get 72.", "Work out 8 × 10, then take away 8."),
  g5mm.blank("b2", "63 ÷ 9 = ____", ["7"], "9 × 7 = 63, so 63 ÷ 9 = 7.", "Which number times 9 makes 63?"),
  g5mm.short("s1", "30 children sit in rows of 5. How many rows are there?", ["6", "six"], "30 ÷ 5 = 6 rows.", "Divide the children by the number in each row."),
  g5mm.short("s2", "A pack has 4 yoghurts. How many yoghurts are in 7 packs?", ["28", "twenty-eight", "twenty eight"], "7 packs of 4 is 7 × 4 = 28.", "Multiply the packs by the yoghurts in each."),

  // Mathematics · Area & perimeter
  g5ma.mcq("m1", "What is the area of a square with sides of 6 cm?", ["24 cm²", "12 cm²", "36 cm²", "6 cm²"], 2, "Area = length × width = 6 × 6 = 36 cm².", "Multiply the side by itself."),
  g5ma.mcq("m2", "What is the perimeter of a rectangle 7 cm long and 2 cm wide?", ["14 cm", "18 cm", "9 cm", "16 cm"], 1, "Add all four sides: 7 + 2 + 7 + 2 = 18 cm.", "A rectangle has two long sides and two short sides."),
  g5ma.mcq("m3", "Which unit is used for area?", ["cm", "cm²", "kg", "litres"], 1, "Area counts squares, so it uses square units like cm².", "Area is measured in squares."),
  g5ma.mcq("m4", "What is perimeter?", ["The space inside a shape", "The distance all the way around a shape", "The number of corners", "The height of a shape"], 1, "Perimeter is the total length of the edges around a shape.", "Think of walking around the edge of a field."),
  g5ma.mcq("m5", "Which shape has an area of 12 cm²?", ["A 3 cm by 4 cm rectangle", "A 6 cm by 6 cm square", "A 2 cm by 5 cm rectangle", "A 12 cm by 12 cm square"], 0, "3 × 4 = 12 cm². The others are 36, 10 and 144 cm².", "Multiply length by width for each shape.", "hard"),
  g5ma.blank("b1", "A rectangle is 4 cm by 2 cm. Its area is ____ cm².", ["8"], "Area = 4 × 2 = 8 cm².", "Multiply the length by the width."),
  g5ma.blank("b2", "A rectangle is 4 cm by 2 cm. Its perimeter is ____ cm.", ["12"], "Perimeter = 4 + 2 + 4 + 2 = 12 cm.", "Add all four sides."),
  g5ma.short("s1", "A square has a perimeter of 20 cm. How long is each side in cm?", ["5", "five"], "A square has 4 equal sides: 20 ÷ 4 = 5 cm.", "Share the perimeter between 4 equal sides."),
  g5ma.short("s2", "A garden is 10 m long and 3 m wide. What is its area in m²?", ["30", "thirty"], "Area = 10 × 3 = 30 m².", "Multiply the length by the width."),

  // Science · Plants
  g5sp.mcq("m1", "Which part of a plant makes food using sunlight?", ["Roots", "Leaves", "Flowers", "Seeds"], 1, "Leaves contain chlorophyll, which traps sunlight to make food.", "Which part is usually green and flat?"),
  g5sp.mcq("m2", "What does the stem of a plant do?", ["Holds the plant up and carries water", "Makes seeds", "Only soaks up sunlight", "Attracts bees"], 0, "The stem supports the plant and carries water from the roots to the leaves.", "Think of the stem as a support and a pipe."),
  g5sp.mcq("m3", "Which gas do plants take in from the air to make food?", ["Oxygen", "Nitrogen", "Carbon dioxide", "Helium"], 2, "Plants use carbon dioxide, water and sunlight to make food.", "It is the gas we breathe out."),
  g5sp.mcq("m4", "Why are many flowers brightly coloured?", ["To attract insects for pollination", "To keep warm", "To store water", "To scare animals away"], 0, "Bright petals attract insects, which carry pollen between flowers.", "Who visits flowers?"),
  g5sp.mcq("m5", "A plant is watered with very salty water every day. What will most likely happen?", ["It grows faster", "It wilts and becomes unhealthy", "It turns blue", "Nothing changes"], 1, "Salty water damages the roots, so the plant cannot take in the water it needs and wilts.", "Plants need clean water through their roots.", "hard"),
  g5sp.blank("b1", "Plants give out the gas ____ when they make food.", ["oxygen", "o2"], "Photosynthesis makes food and gives out oxygen.", "It is the gas we need to breathe in."),
  g5sp.blank("b2", "The part of a plant that can grow into a new plant is the ____.", ["seed", "seeds"], "A seed contains a tiny plant and a food store.", "You plant it in soil."),
  g5sp.short("s1", "Name the green substance in leaves that traps sunlight.", ["chlorophyll", "chlorophyl"], "Chlorophyll is the green pigment that absorbs light for photosynthesis.", "It starts with 'chloro'."),
  g5sp.short("s2", "What do insects carry from flower to flower to help plants make seeds?", ["pollen"], "Insects carry pollen between flowers, which is called pollination.", "It is a yellow powder."),

  // Science · Water cycle
  g5sw.mcq("m1", "What heats the water in seas and lakes so it evaporates?", ["The Moon", "The Sun", "The wind", "Rocks"], 1, "Energy from the Sun warms the water and turns some of it into water vapour.", "What gives us heat and light during the day?"),
  g5sw.mcq("m2", "Rain, snow, sleet and hail are all types of...", ["evaporation", "condensation", "precipitation", "collection"], 2, "Water falling from clouds in any form is called precipitation.", "It is the stage where water falls back down."),
  g5sw.mcq("m3", "Where does rainwater collect after it falls?", ["In rivers, lakes and seas", "Only in clouds", "In the Sun", "Nowhere"], 0, "Rain runs into rivers, lakes and seas or soaks into the ground. This is collection.", "Where can you see lots of water on the ground?"),
  g5sw.mcq("m4", "Why do water droplets form on the outside of a cold glass of juice?", ["Water leaks through the glass", "Water vapour in the air condenses on the cold glass", "The juice evaporates", "The glass melts"], 1, "Water vapour in the air cools when it touches the cold glass and turns back into liquid: condensation.", "The water comes from the air, not the juice.", "hard"),
  g5sw.mcq("m5", "Water vapour is water in which state?", ["Solid", "Liquid", "Gas", "Rock"], 2, "Water vapour is water as a gas.", "You cannot see it or pour it."),
  g5sw.blank("b1", "Ice turning into liquid water is called ____.", ["melting", "melt"], "When ice warms up it melts and becomes liquid water.", "It happens to ice cream on a hot day."),
  g5sw.blank("b2", "Pure water freezes into ice at ____ °C.", ["0", "zero"], "Water freezes at 0 °C.", "It is the number for 'nothing'."),
  g5sw.short("s1", "Name one type of precipitation.", ["rain", "snow", "hail", "sleet", "drizzle"], "Rain, snow, sleet and hail are all precipitation.", "What falls from clouds?"),
  g5sw.short("s2", "Why do puddles dry up faster on a sunny day?", ["evaporat", "heat", "sun", "warm"], "The Sun's heat makes the water evaporate faster into water vapour.", "Think about what heat does to water."),

  // Science · Forces & magnets
  g5sf.mcq("m1", "Which of these is attracted to a magnet?", ["A plastic spoon", "An iron nail", "A wooden block", "A glass marble"], 1, "Iron is a magnetic metal, so an iron nail is attracted to a magnet.", "Look for the metal."),
  g5sf.mcq("m2", "What is the force of air pushing against a moving object called?", ["Gravity", "Air resistance", "Magnetism", "Upthrust"], 1, "Air resistance pushes against things moving through air and slows them down.", "It is the air resisting the movement."),
  g5sf.mcq("m3", "Which surface has the most friction?", ["Ice", "Sandpaper", "Glass", "A polished floor"], 1, "Rough surfaces like sandpaper grip more, so they have more friction.", "Rough or smooth?"),
  g5sf.mcq("m4", "What happens when two north poles of magnets are pushed together?", ["They attract", "They repel", "Nothing happens", "They stick together forever"], 1, "Like poles (north and north) repel, or push each other away.", "Like poles do the opposite of sticking."),
  g5sf.mcq("m5", "Why do trainers have bumpy rubber soles?", ["To look nice", "To increase friction so you do not slip", "To make you lighter", "To repel water"], 1, "Bumpy, grippy soles increase friction with the ground so your feet do not slide.", "Think about what stops you slipping.", "hard"),
  g5sf.blank("b1", "Like poles ____ each other.", ["repel", "push away", "push"], "Two north poles or two south poles repel.", "The opposite of attract."),
  g5sf.blank("b2", "The force that pulls things down towards the Earth is ____.", ["gravity"], "Gravity pulls objects towards the centre of the Earth.", "It makes a dropped apple fall."),
  g5sf.short("s1", "Name a metal that is attracted to a magnet.", ["iron", "steel", "nickel", "cobalt"], "Iron, steel, nickel and cobalt are magnetic metals.", "Paper clips are made of it."),
  g5sf.short("s2", "Do you use a push or a pull to open a drawer?", ["pull"], "You pull a drawer towards you to open it.", "Is the drawer moving towards you or away?"),

  // English · Punctuation
  g5ep.mcq("m1", "Which sentence should end with a question mark?", ["I like apples", "What time is it", "Close the door", "We went home"], 1, "'What time is it' asks something, so it needs a question mark.", "Which one asks something?"),
  g5ep.mcq("m2", "Which word needs a capital letter? 'We visited paris last summer.'", ["visited", "paris", "last", "summer"], 1, "Paris is the name of a place, so it needs a capital P.", "Names of places need capitals."),
  g5ep.mcq("m3", "Where should the comma go? 'I bought eggs milk and bread.'", ["After 'eggs'", "After 'bought'", "After 'and'", "After 'bread'"], 0, "Commas separate items in a list: 'eggs, milk and bread'.", "Commas go between list items."),
  g5ep.mcq("m4", "Which sentence uses speech marks correctly?", ["\"Come here,\" said Mum.", "Come here, \"said Mum.\"", "\"Come here, said Mum.\"", "Come \"here,\" said Mum."], 0, "Speech marks go around only the words that are spoken, with the comma inside.", "Put speech marks around what Mum actually says."),
  g5ep.mcq("m5", "Which is correct for the toys belonging to two boys?", ["the boy's toys", "the boys' toys", "the boys toy's", "the boys's toys"], 1, "For a plural ending in s, the apostrophe goes after the s: the boys' toys.", "There is more than one boy.", "hard"),
  g5ep.blank("b1", "Write the short form: do not = ____", ["don't"], "The apostrophe in don't replaces the missing letter o.", "Join the words and use an apostrophe for the missing letter."),
  g5ep.blank("b2", "Type the punctuation mark that shows a strong feeling: \"Watch out____\"", ["!"], "An exclamation mark shows a strong feeling or a warning.", "It looks like a line with a dot under it."),
  g5ep.short("s1", "Write the short form of 'I am'.", ["i'm"], "I am becomes I'm. The apostrophe replaces the a.", "Use an apostrophe for the missing letter."),
  g5ep.short("s2", "Which punctuation mark shows that letters are missing in \"can't\"?", ["apostrophe"], "An apostrophe shows where letters have been left out.", "It is the small mark between the n and the t."),

  // English · Reading detective
  g5er.mcq("m1", "'Jack yawned and rubbed his eyes.' How does Jack feel?", ["Excited", "Tired", "Angry", "Scared"], 1, "Yawning and rubbing your eyes are clues that someone is tired.", "What makes people yawn?"),
  g5er.mcq("m2", "'The ground was white and the children built a snowman.' What season is it?", ["Summer", "Spring", "Winter", "Autumn"], 2, "Snow on the ground is a clue that it is winter.", "When does it usually snow?"),
  g5er.mcq("m3", "What does it mean to 'infer'?", ["Copy the text", "Work something out from clues", "Read aloud", "Skip a word"], 1, "Inferring means using clues in the text to work out something the writer does not say directly.", "Think like a detective."),
  g5er.mcq("m4", "'Priya's hands shook as she walked on stage.' Why might her hands shake?", ["She was nervous", "She was bored", "She was sleepy", "She was full"], 0, "Shaking hands before going on stage suggest she feels nervous.", "How do people feel before performing?"),
  g5er.mcq("m5", "'The dog wagged its tail and ran to the door when it heard the car.' What can we infer?", ["The dog is scared of cars", "The dog's owner has come home", "The dog is hungry", "The dog is asleep"], 1, "The happy tail wag and running to the door when a car arrives suggest the owner is home.", "Who might be in the car?", "hard"),
  g5er.blank("b1", "'Ben slammed the door and stomped up the stairs.' Ben is feeling ____.", ["angry", "cross", "mad", "upset", "furious", "annoyed", "grumpy"], "Slamming doors and stomping are clues that Ben is angry.", "How do you feel when you slam a door?"),
  g5er.blank("b2", "The person who tells a story is called the ____.", ["narrator"], "The narrator is the voice telling the story.", "It starts with 'narr'."),
  g5er.short("s1", "'Ella smiled from ear to ear when she opened the present.' How does Ella feel?", ["happy", "pleased", "delighted", "excited", "glad", "joyful", "thrilled"], "A big smile when opening a present shows she is happy.", "Look at her face."),
  g5er.short("s2", "'The plates were empty and everyone was patting their tummies.' What has just happened?", ["ate", "eaten", "meal", "dinner", "lunch", "food", "eating", "full", "breakfast", "feast"], "Empty plates and patted tummies are clues that everyone has just eaten a meal.", "Why would plates be empty?"),

  // English · Descriptive writing
  g5ed.mcq("m1", "Which sentence uses a simile?", ["The sun is hot.", "Her smile was as bright as the sun.", "The dog barked.", "I like summer."], 1, "A simile compares using 'like' or 'as': 'as bright as the sun'.", "Look for 'like' or 'as'."),
  g5ed.mcq("m2", "Which verb best describes a slow, relaxed walk?", ["Sprinted", "Dashed", "Strolled", "Raced"], 2, "'Strolled' means walked slowly and calmly. The others are fast.", "Which one is not fast?"),
  g5ed.mcq("m3", "'The sizzling sausages' appeals mostly to which sense?", ["Sight", "Hearing", "Smell", "Touch"], 1, "Sizzling is a sound, so it appeals to hearing.", "What does sizzling sound like?"),
  g5ed.mcq("m4", "Which sentence uses the most powerful adjectives?", ["The dog was big.", "The enormous, shaggy dog bounded over.", "There was a dog.", "The dog was nice."], 1, "'Enormous' and 'shaggy' give a clear, vivid picture.", "Which one helps you picture the dog best?"),
  g5ed.mcq("m5", "'The wind howled' is an example of...", ["a simile", "personification", "a full stop", "a list"], 1, "Howling is something animals do, so giving it to the wind is personification.", "Is the wind being described like a living thing?", "hard"),
  g5ed.blank("b1", "In 'The tall tree swayed', the adjective is ____.", ["tall"], "'Tall' describes the noun 'tree'.", "Which word describes the tree?"),
  g5ed.blank("b2", "A simile compares two things using 'like' or '____'.", ["as"], "Similes use 'like' or 'as', e.g. 'as cold as ice'.", "It is a two-letter word."),
  g5ed.short("s1", "Write one adjective to describe the sea.", ["blue", "calm", "wild", "stormy", "deep", "sparkly", "sparkling", "huge", "vast", "rough", "choppy", "salty", "cold", "grey", "gray", "shimmering", "glistening", "wavy", "endless", "green", "turquoise", "dark", "gentle", "peaceful", "icy", "crashing", "roaring", "foamy", "murky", "clear", "glittering", "beautiful", "big", "wide", "freezing", "angry"], "An adjective describes a noun, e.g. 'the stormy sea'.", "What does the sea look or feel like?"),
  g5ed.short("s2", "Which sense do you use when you hear birds singing?", ["hearing", "hear", "sound", "ears", "ear"], "Hearing birds singing uses your sense of hearing.", "Which body part do you use?"),
];

/* ---------------------------------- GRADE 7 --------------------------------- */

const g7mf = topic(7, "math", "Fractions & decimals", "mf");
const g7mr = topic(7, "math", "Ratios & proportion", "mr");
const g7ma = topic(7, "math", "Algebra basics", "ma");
const g7sc = topic(7, "science", "Cells", "sc");
const g7sf = topic(7, "science", "Forces & motion", "sf");
const g7se = topic(7, "science", "Ecosystems", "se");
const g7ep = topic(7, "english", "Paragraph writing", "ep");
const g7eg = topic(7, "english", "Grammar & punctuation", "eg");
const g7er = topic(7, "english", "Reading comprehension", "er");

const GRADE_7: Question[] = [
  // Mathematics · Fractions & decimals
  g7mf.mcq("m1", "What is 0.25 as a fraction in its simplest form?", ["1/4", "25/10", "2/5", "1/25"], 0, "0.25 = 25/100, and dividing top and bottom by 25 gives 1/4.", "0.25 is 25 hundredths."),
  g7mf.mcq("m2", "What is 3/4 of 60?", ["15", "20", "45", "80"], 2, "1/4 of 60 is 15, so 3/4 is 3 × 15 = 45.", "Find 1/4 first, then multiply by 3."),
  g7mf.mcq("m3", "Which is the largest?", ["0.7", "2/3", "0.65", "3/5"], 0, "As decimals: 0.7, 0.667, 0.65 and 0.6. The largest is 0.7.", "Change them all to decimals."),
  g7mf.mcq("m4", "Work out 2/5 × 3/4.", ["3/10", "5/9", "6/9", "8/15"], 0, "Multiply tops and bottoms: 6/20, which simplifies to 3/10.", "Multiply the numerators, then the denominators.", "hard"),
  g7mf.mcq("m5", "What is 1 ÷ 1/4?", ["1/4", "4", "0.25", "1"], 1, "There are 4 quarters in 1, so 1 ÷ 1/4 = 4.", "How many quarters fit into one whole?", "hard"),
  g7mf.blank("b1", "Write 0.35 as a percentage: ____%", ["35"], "Multiply by 100: 0.35 × 100 = 35%.", "Per cent means out of 100."),
  g7mf.blank("b2", "1/8 as a decimal is ____", ["0.125"], "1 ÷ 8 = 0.125.", "Half of 1/4 (0.25)."),
  g7mf.short("s1", "Work out 5/6 − 1/3. Give your answer in its simplest form.", ["1/2"], "1/3 = 2/6, so 5/6 − 2/6 = 3/6 = 1/2.", "Change 1/3 into sixths first."),
  g7mf.short("s2", "Write 7/20 as a decimal.", ["0.35"], "7/20 = 35/100 = 0.35.", "Make the denominator 100."),

  // Mathematics · Ratios & proportion
  g7mr.mcq("m1", "Simplify 15 : 25.", ["3 : 5", "5 : 3", "1 : 5", "15 : 5"], 0, "Divide both parts by 5: 15 : 25 = 3 : 5.", "Find the highest common factor."),
  g7mr.mcq("m2", "There are 3 boys for every 4 girls. What fraction of the class are boys?", ["3/4", "3/7", "4/7", "1/3"], 1, "There are 3 + 4 = 7 parts, and 3 of them are boys, so 3/7.", "Add the parts to find the whole."),
  g7mr.mcq("m3", "5 pens cost £2. How much do 15 pens cost?", ["£4", "£6", "£10", "£30"], 1, "15 is 3 times 5, so the cost is 3 × £2 = £6.", "How many lots of 5 pens are in 15?"),
  g7mr.mcq("m4", "A map scale is 1 : 50 000. How far is 2 cm on the map in real life?", ["1 km", "100 m", "10 km", "50 km"], 0, "2 × 50 000 = 100 000 cm = 1000 m = 1 km.", "Multiply, then convert centimetres to kilometres.", "hard"),
  g7mr.mcq("m5", "Red and blue paint are mixed in the ratio 2 : 5. You make 35 ml in total. How much is red?", ["7 ml", "10 ml", "14 ml", "25 ml"], 1, "There are 7 parts, so one part is 35 ÷ 7 = 5 ml. Red is 2 parts = 10 ml.", "Find the value of one part first.", "hard"),
  g7mr.blank("b1", "If 4 apples cost 80p, 1 apple costs ____p.", ["20"], "80 ÷ 4 = 20p each.", "Divide the cost by the number of apples."),
  g7mr.blank("b2", "Simplify 8 : 12 = 2 : ____", ["3"], "Divide both parts by 4: 8 : 12 = 2 : 3.", "What did you divide 8 by to get 2?"),
  g7mr.short("s1", "Share £60 in the ratio 1 : 2. What is the larger share?", ["40", "£40"], "There are 3 parts, so one part is £20. The larger share is 2 × £20 = £40.", "Add the ratio parts first."),
  g7mr.short("s2", "A car uses 6 litres of fuel for 90 km. How many litres does it use for 30 km?", ["2"], "30 km is one third of 90 km, so it uses 6 ÷ 3 = 2 litres.", "How does 30 compare with 90?"),

  // Mathematics · Algebra basics
  g7ma.mcq("m1", "Simplify 5x − 2x.", ["3x", "7x", "3", "10x"], 0, "Collect like terms: 5x − 2x = 3x.", "5 lots of x take away 2 lots of x."),
  g7ma.mcq("m2", "If a = 4, what is 3a + 2?", ["9", "34", "14", "12"], 2, "3a means 3 × 4 = 12, then 12 + 2 = 14.", "Replace a with 4 and multiply first."),
  g7ma.mcq("m3", "Solve 3x = 21.", ["x = 18", "x = 7", "x = 24", "x = 63"], 1, "Divide both sides by 3: x = 7.", "Do the opposite of multiplying by 3."),
  g7ma.mcq("m4", "Expand 4(2y − 3).", ["8y − 3", "8y − 12", "6y − 7", "8y + 12"], 1, "Multiply each term inside by 4: 4 × 2y = 8y and 4 × −3 = −12.", "Multiply both terms in the bracket.", "hard"),
  g7ma.mcq("m5", "Solve 5x − 4 = 2x + 11.", ["x = 3", "x = 7", "x = 15", "x = 5"], 3, "Subtract 2x: 3x − 4 = 11. Add 4: 3x = 15, so x = 5.", "Get the x terms on one side first.", "hard"),
  g7ma.blank("b1", "Solve: x ÷ 3 = 6, so x = ____", ["18"], "Multiply both sides by 3: x = 18.", "Do the opposite of dividing by 3."),
  g7ma.blank("b2", "If n = 5, then 2n − 1 = ____", ["9"], "2 × 5 = 10, and 10 − 1 = 9.", "Replace n with 5."),
  g7ma.short("s1", "Expand 3(x + 4).", ["3x + 12", "12 + 3x"], "Multiply each term by 3: 3x + 12.", "Multiply both x and 4 by 3."),
  g7ma.short("s2", "Simplify 6y + 3 − 2y + 5.", ["4y + 8", "8 + 4y"], "Collect the y terms (6y − 2y = 4y) and the numbers (3 + 5 = 8): 4y + 8.", "Group the y terms and the numbers separately."),

  // Science · Cells
  g7sc.mcq("m1", "Which structure controls what enters and leaves a cell?", ["Cell wall", "Cell membrane", "Nucleus", "Vacuole"], 1, "The cell membrane controls the movement of substances in and out.", "It is the thin layer around every cell."),
  g7sc.mcq("m2", "Where does photosynthesis happen in a plant cell?", ["Mitochondria", "Nucleus", "Chloroplasts", "Cytoplasm"], 2, "Chloroplasts contain chlorophyll, which absorbs light for photosynthesis.", "Which part is green?"),
  g7sc.mcq("m3", "What do scientists use to see cells?", ["A telescope", "A microscope", "A periscope", "A stethoscope"], 1, "Cells are too small to see with the eye, so we use a microscope.", "'Micro' means very small."),
  g7sc.mcq("m4", "What is a group of similar cells working together called?", ["An organ", "A tissue", "A system", "An organism"], 1, "Similar cells form a tissue; tissues form organs; organs form systems.", "Cells → ? → organs."),
  g7sc.mcq("m5", "Why do muscle cells contain many mitochondria?", ["To store water", "To release lots of energy for movement", "To make food", "To give the cell its shape"], 1, "Mitochondria release energy by respiration, and muscles need a lot of energy to contract.", "What do mitochondria do?", "hard"),
  g7sc.blank("b1", "The jelly-like substance where most chemical reactions in a cell happen is the ____.", ["cytoplasm"], "Most of the cell's reactions take place in the cytoplasm.", "It starts with 'cyto'."),
  g7sc.blank("b2", "The strong outer layer that supports a plant cell is the cell ____.", ["wall"], "The cell wall is made of cellulose and gives plant cells support.", "Animal cells do not have one."),
  g7sc.short("s1", "Name the type of cell that carries oxygen around the body.", ["red blood cell", "red blood cells", "red cell", "red cells"], "Red blood cells contain haemoglobin, which carries oxygen.", "It is found in blood and is red."),
  g7sc.short("s2", "What is the smallest unit of life called?", ["cell", "cells"], "All living things are made of cells, the smallest unit of life.", "This whole topic is about them."),

  // Science · Forces & motion
  g7sf.mcq("m1", "What is weight?", ["The amount of matter in an object", "The force of gravity on an object", "How fast something moves", "The size of an object"], 1, "Weight is a force: the pull of gravity on a mass, measured in newtons.", "Weight is measured in newtons."),
  g7sf.mcq("m2", "A cyclist pushes forward with 200 N and air resistance is 50 N. What is the resultant force?", ["250 N forward", "150 N forward", "150 N backward", "50 N forward"], 1, "The forces act in opposite directions: 200 − 50 = 150 N forward.", "Subtract forces acting in opposite directions."),
  g7sf.mcq("m3", "Which of these reduces friction?", ["Rough tyres", "Oil on a bike chain", "Sand on an icy path", "Brakes"], 1, "Oil is a lubricant: it lets surfaces slide past each other more easily.", "Which one makes things slippery?"),
  g7sf.mcq("m4", "A runner covers 400 m in 80 s. What is the runner's average speed?", ["5 m/s", "320 m/s", "4 m/s", "50 m/s"], 0, "Speed = distance ÷ time = 400 ÷ 80 = 5 m/s.", "Divide distance by time.", "hard"),
  g7sf.mcq("m5", "An astronaut goes from the Earth to the Moon. What happens to their mass?", ["It gets smaller", "It stays the same", "It becomes zero", "It doubles"], 1, "Mass is the amount of matter and does not change. Weight is less on the Moon because gravity is weaker.", "Mass and weight are different things.", "hard"),
  g7sf.blank("b1", "Distance = speed × ____", ["time"], "Rearranging speed = distance ÷ time gives distance = speed × time.", "Speed = distance ÷ ?"),
  g7sf.blank("b2", "When the forces on a moving object are balanced, its speed stays the ____.", ["same", "constant"], "Balanced forces mean no change in motion, so the speed stays the same.", "Balanced forces cause no change."),
  g7sf.short("s1", "A bus travels at 30 km/h for 3 hours. How far does it go in km?", ["90"], "Distance = speed × time = 30 × 3 = 90 km.", "Multiply speed by time."),
  g7sf.short("s2", "Name the force that acts against a boat moving through water.", ["water resistance", "drag", "friction", "resistance"], "Water resistance (drag) pushes against objects moving through water.", "Like air resistance, but in water."),

  // Science · Ecosystems
  g7se.mcq("m1", "What does an arrow in a food chain show?", ["The direction energy is passed", "Which animal is biggest", "Where the animal lives", "Which animal is fastest"], 0, "Arrows point from the food to the eater, showing the direction energy flows.", "Arrows point to the animal doing the eating."),
  g7se.mcq("m2", "An animal that eats only plants is a...", ["carnivore", "herbivore", "omnivore", "decomposer"], 1, "Herbivores eat only plants.", "'Herb' is a clue."),
  g7se.mcq("m3", "Which of these is a predator?", ["Grass", "An owl", "A leaf", "A mushroom"], 1, "An owl hunts and eats other animals, so it is a predator.", "Which one hunts?"),
  g7se.mcq("m4", "What is a habitat?", ["The place where an organism lives", "A type of food", "An animal's young", "A group of plants"], 0, "A habitat is the natural home of an organism.", "Where does it live?"),
  g7se.mcq("m5", "Why are there usually fewer foxes than rabbits in an ecosystem?", ["Foxes are lazy", "Energy is lost at each step of a food chain", "Rabbits eat foxes", "Foxes do not need food"], 1, "Energy is lost as heat and movement at each level, so less energy is available to support animals higher up.", "Think about energy moving up the chain.", "hard"),
  g7se.blank("b1", "An animal that eats both plants and animals is an ____.", ["omnivore"], "Omnivores eat both plants and animals.", "'Omni' means all."),
  g7se.blank("b2", "Fungi and bacteria that break down dead material are called ____.", ["decomposers", "decomposer"], "Decomposers break down dead matter and return nutrients to the soil.", "They decompose things."),
  g7se.short("s1", "What is the main source of energy for almost every food chain?", ["sun", "sunlight", "solar"], "Producers capture energy from sunlight, which then passes along the food chain.", "Plants need it to make food."),
  g7se.short("s2", "Give one way a polar bear is adapted to its cold habitat.", ["fur", "fat", "blubber", "white", "camouflage", "paws", "thick", "small ears"], "Polar bears have thick fur and fat for warmth, white fur for camouflage and large paws for walking on snow.", "Think about keeping warm and hiding."),

  // English · Paragraph writing
  g7ep.mcq("m1", "When should you start a new paragraph?", ["After every sentence", "When the topic, time, place or speaker changes", "Only at the very end", "Never in a story"], 1, "Use TiPToP: start a new paragraph for a new time, place, topic or person.", "Remember TiPToP."),
  g7ep.mcq("m2", "Which linking word shows a result?", ["However", "Therefore", "Although", "Meanwhile"], 1, "'Therefore' shows that something happens because of what came before.", "Which word means 'so'?"),
  g7ep.mcq("m3", "In a paragraph, what does PEE stand for?", ["Point, Evidence, Explain", "Plan, Edit, End", "Point, Example, End", "Paragraph, Essay, Edit"], 0, "PEE: make a Point, give Evidence, then Explain it.", "Start with what you want to say."),
  g7ep.mcq("m4", "Which is the best concluding sentence for a paragraph about why dogs make good pets?", ["Dogs have four legs.", "For all these reasons, dogs make loyal and loving pets.", "My cousin has a cat.", "Dogs can be big or small."], 1, "A concluding sentence sums up the paragraph's main idea.", "Which one sums up the point?"),
  g7ep.mcq("m5", "Which sentence does NOT belong in a paragraph about healthy eating?", ["Fruit and vegetables give us vitamins.", "Water keeps our bodies hydrated.", "My favourite football team won yesterday.", "Too much sugar can harm our teeth."], 2, "Every sentence in a paragraph should support its main idea. Football is off topic.", "Which one is not about food or drink?", "hard"),
  g7ep.blank("b1", "A word like 'however' or 'furthermore' that joins ideas is called a ____ word.", ["linking", "connective", "connecting", "transition"], "Linking words (connectives) join ideas and guide the reader.", "It links ideas together."),
  g7ep.blank("b2", "The last sentence that sums up a paragraph is the ____ sentence.", ["concluding", "closing", "conclusion", "final"], "A concluding sentence wraps up the paragraph's point.", "It concludes the paragraph."),
  g7ep.short("s1", "Name a linking word that shows contrast.", ["however", "but", "although", "whereas", "on the other hand", "yet", "nevertheless", "though", "despite", "in contrast", "instead"], "Contrast words such as 'however' show a different or opposite idea.", "Which word means 'but'?"),
  g7ep.short("s2", "Name a linking phrase that shows an example is coming.", ["for example", "for instance", "such as", "e.g"], "'For example', 'for instance' and 'such as' introduce examples.", "It often comes before evidence."),

  // English · Grammar & punctuation
  g7eg.mcq("m1", "Which word is a verb?", ["happy", "quickly", "jumped", "table"], 2, "A verb is an action or doing word: 'jumped'.", "Which one is an action?"),
  g7eg.mcq("m2", "Choose the correct word: '____ going to be late.'", ["Your", "You're", "Youre", "Yore"], 1, "You're is short for 'you are': 'You are going to be late.'", "Try replacing it with 'you are'."),
  g7eg.mcq("m3", "Which sentence uses a semicolon correctly?", ["I was tired; I went to bed early.", "I was; tired I went to bed.", "I; was tired.", "I was tired I; went to bed."], 0, "A semicolon joins two complete, closely linked sentences.", "Both sides must make sense alone.", "hard"),
  g7eg.mcq("m4", "What is the plural of 'child'?", ["childs", "children", "childes", "childen"], 1, "'Child' has an irregular plural: 'children'.", "It does not just add an s."),
  g7eg.mcq("m5", "Which sentence is in the past tense?", ["She walks to school.", "She will walk to school.", "She walked to school.", "She is walking to school."], 2, "'Walked' tells us the action already happened.", "Look for the -ed ending."),
  g7eg.blank("b1", "Choose: I have ____ apples than you. (fewer / less)", ["fewer"], "Use 'fewer' for things you can count, like apples.", "Can you count apples?", true),
  g7eg.blank("b2", "Choose: The dog wagged ____ tail. (its / it's)", ["its"], "'Its' shows belonging. 'It's' means 'it is'.", "Does 'it is tail' make sense?", true),
  g7eg.short("s1", "What type of word is 'quickly'?", ["adverb"], "'Quickly' describes how something is done, so it is an adverb.", "It describes a verb."),
  g7eg.short("s2", "Correct the verb in: 'She don't like carrots.'", ["doesn't", "does not"], "With 'she', use 'doesn't': 'She doesn't like carrots.'", "She does / she doesn't."),

  // English · Reading comprehension
  g7er.mcq("m1", "Which of these is an opinion?", ["Paris is in France.", "Water boils at 100 °C.", "Chocolate is the best food in the world.", "There are 7 days in a week."], 2, "'Best' is a personal view that cannot be proved, so it is an opinion.", "Which one can't be proved?"),
  g7er.mcq("m2", "What is the main purpose of an advert?", ["To persuade", "To instruct you how to cook", "To record history", "To describe a dream"], 0, "Adverts try to persuade you to buy or do something.", "What does an advert want you to do?"),
  g7er.mcq("m3", "What does 'skimming' a text mean?", ["Reading every word slowly", "Reading quickly to get the general idea", "Reading it backwards", "Copying it out"], 1, "Skimming is reading quickly for the gist.", "Like skimming a stone across water."),
  g7er.mcq("m4", "'The ancient castle loomed over the village.' What does 'loomed' suggest?", ["The castle was small and friendly", "The castle appeared large and threatening", "The castle was falling down", "The castle was far away"], 1, "'Loomed' suggests something large, dark and threatening.", "Think about the mood of the word.", "hard"),
  g7er.mcq("m5", "A writer says 'Only a fool would skip breakfast.' What technique is this?", ["A fact", "A simile", "Emotive language to persuade", "A list"], 2, "Calling someone a fool uses emotive language to pressure the reader into agreeing.", "How does it make the reader feel?", "hard"),
  g7er.blank("b1", "Reading quickly to find a specific fact, such as a date, is called ____.", ["scanning", "scan"], "Scanning means searching quickly for particular information.", "Like a scanner looking for one thing."),
  g7er.blank("b2", "A text that tells you how to do something is an ____ text.", ["instruction", "instructional", "instructions"], "Instruction texts give steps to follow, like a recipe.", "A recipe is one."),
  g7er.short("s1", "'The puppy cowered in the corner, trembling.' How does the puppy feel?", ["scared", "afraid", "frightened", "terrified", "nervous", "fear", "anxious", "worried"], "Cowering and trembling are clues that the puppy is frightened.", "Why would an animal hide and shake?"),
  g7er.short("s2", "What does a glossary in a book tell you?", ["meaning", "meanings", "definition", "definitions", "what words mean", "explain"], "A glossary lists key words and their meanings.", "It is like a mini dictionary."),
];

/* ---------------------------------- GRADE 10 -------------------------------- */

const g10mq = topic(10, "math", "Quadratics", "mq");
const g10mt = topic(10, "math", "Trigonometry", "mt");
const g10ms = topic(10, "math", "Statistics", "ms");
const g10sc = topic(10, "science", "Chemical reactions", "sc");
const g10se = topic(10, "science", "Electricity", "se");
const g10sg = topic(10, "science", "Genetics", "sg");
const g10ee = topic(10, "english", "Essay writing", "ee");
const g10em = topic(10, "english", "Macbeth", "em");
const g10el = topic(10, "english", "Language analysis", "el");

const GRADE_10: Question[] = [
  // Mathematics · Quadratics
  g10mq.mcq("m1", "Expand (x + 3)(x − 2).", ["x² + x − 6", "x² − x − 6", "x² + 5x − 6", "x² + x + 6"], 0, "x² − 2x + 3x − 6 = x² + x − 6.", "Multiply every term in the first bracket by every term in the second."),
  g10mq.mcq("m2", "Solve x² = 25.", ["x = 5 only", "x = ±5", "x = 12.5", "x = 625"], 1, "Both 5² and (−5)² equal 25, so x = ±5.", "A negative number squared is positive."),
  g10mq.mcq("m3", "What are the solutions of x² − 7x + 10 = 0?", ["x = −2 and x = −5", "x = 1 and x = 10", "x = 2 and x = 5", "x = 3 and x = 4"], 2, "x² − 7x + 10 = (x − 2)(x − 5), so x = 2 or x = 5.", "Find two numbers that multiply to 10 and add to −7.", "hard"),
  g10mq.mcq("m4", "What is the y-intercept of y = x² − 4x + 3?", ["−4", "1", "3", "−3"], 2, "At x = 0, y = 3, so the curve crosses the y-axis at 3.", "Substitute x = 0."),
  g10mq.mcq("m5", "What is the turning point of y = (x − 2)² + 5?", ["(−2, 5)", "(2, 5)", "(5, 2)", "(2, −5)"], 1, "In y = (x − a)² + b the turning point is (a, b), so (2, 5).", "Which x-value makes the bracket zero?", "hard"),
  g10mq.blank("b1", "Factorise: x² − 16 = (x + 4)(x − ____)", ["4"], "This is a difference of two squares: x² − 4² = (x + 4)(x − 4).", "16 is a square number."),
  g10mq.blank("b2", "The discriminant of ax² + bx + c is b² − ____", ["4ac"], "The discriminant is b² − 4ac. It tells you how many real roots there are.", "It is under the square root in the quadratic formula."),
  g10mq.short("s1", "Solve x² + 2x − 8 = 0. Give both solutions.", [], "x² + 2x − 8 = (x + 4)(x − 2), so x = −4 or x = 2.", "Find two numbers that multiply to −8 and add to 2.", {
    points: [p("x = 2", "2"), p("x = −4", "-4", "−4")],
    minPoints: 2,
    modelAnswer: "x = 2 or x = −4",
  }),
  g10mq.short("s2", "How many real solutions does x² + 6x + 9 = 0 have?", ["1", "one"], "x² + 6x + 9 = (x + 3)², so there is one repeated solution, x = −3.", "Check the discriminant: 36 − 36."),

  // Mathematics · Trigonometry
  g10mt.mcq("m1", "In a right-angled triangle, cos θ equals...", ["opposite ÷ hypotenuse", "adjacent ÷ hypotenuse", "opposite ÷ adjacent", "hypotenuse ÷ adjacent"], 1, "SOH CAH TOA: cos θ = adjacent ÷ hypotenuse.", "Remember CAH."),
  g10mt.mcq("m2", "What is tan 45°?", ["0", "0.5", "1", "√2"], 2, "In a right-angled isosceles triangle the opposite and adjacent sides are equal, so tan 45° = 1.", "At 45° the opposite and adjacent are the same length."),
  g10mt.mcq("m3", "The longest side of a right-angled triangle is the...", ["hypotenuse", "adjacent", "opposite", "base"], 0, "The hypotenuse is opposite the right angle and is always the longest side.", "It is across from the right angle."),
  g10mt.mcq("m4", "In a right-angled triangle, the side opposite angle θ is 3 cm and the hypotenuse is 6 cm. What is θ?", ["30°", "45°", "60°", "90°"], 0, "sin θ = 3 ÷ 6 = 0.5, so θ = 30°.", "Use SOH.", "hard"),
  g10mt.mcq("m5", "A ramp rises 2 m over a horizontal distance of 2 m. What angle does it make with the ground?", ["30°", "45°", "60°", "90°"], 1, "tan θ = 2 ÷ 2 = 1, so θ = 45°.", "Use TOA.", "hard"),
  g10mt.blank("b1", "tan θ = opposite ÷ ____", ["adjacent"], "SOH CAH TOA: tan θ = opposite ÷ adjacent.", "Remember TOA."),
  g10mt.blank("b2", "sin 90° = ____", ["1"], "sin 90° = 1.", "It is the largest value sine can take."),
  g10mt.short("s1", "A right-angled triangle has shorter sides of 6 cm and 8 cm. How long is the hypotenuse in cm?", ["10"], "By Pythagoras, 6² + 8² = 36 + 64 = 100, and √100 = 10 cm.", "Use a² + b² = c²."),
  g10mt.short("s2", "What is the exact value of cos 0°?", ["1", "one"], "cos 0° = 1.", "At 0° the adjacent side equals the hypotenuse."),

  // Mathematics · Statistics
  g10ms.mcq("m1", "What is the mode of 2, 3, 3, 5, 7?", ["2", "3", "4", "5"], 1, "The mode is the most common value: 3 appears twice.", "Which number appears most?"),
  g10ms.mcq("m2", "What is the range of 4, 9, 12, 20?", ["16", "20", "11.25", "4"], 0, "Range = largest − smallest = 20 − 4 = 16.", "Subtract the smallest from the largest."),
  g10ms.mcq("m3", "Which graph is best for showing how temperature changes during a day?", ["Pie chart", "Line graph", "Venn diagram", "Pictogram"], 1, "Line graphs show how a value changes over time.", "Change over time."),
  g10ms.mcq("m4", "A scatter graph shows that more hours of revision go with higher test scores. This is...", ["negative correlation", "no correlation", "positive correlation", "a bar chart"], 2, "When both values increase together, there is positive correlation.", "Do both go up together?", "hard"),
  g10ms.mcq("m5", "The mean of three numbers is 8. Two of them are 5 and 9. What is the third?", ["10", "8", "24", "14"], 0, "The total is 3 × 8 = 24, so the third number is 24 − 5 − 9 = 10.", "Find the total first.", "hard"),
  g10ms.blank("b1", "The difference between the largest and smallest values is the ____.", ["range"], "The range measures the spread of the data.", "It shows how spread out the data is."),
  g10ms.blank("b2", "The most common value in a data set is the ____.", ["mode"], "The mode is the value that appears most often.", "Mode → most."),
  g10ms.short("s1", "Find the median of 8, 2, 10, 4, 6.", ["6"], "In order: 2, 4, 6, 8, 10. The middle value is 6.", "Put the numbers in order first."),
  g10ms.short("s2", "In a pie chart, how many degrees represent 25% of the data?", ["90"], "25% of 360° = 90°.", "A full pie chart is 360°."),

  // Science · Chemical reactions
  g10sc.mcq("m1", "What is produced when an acid reacts with an alkali?", ["Salt and water", "Hydrogen only", "Oxygen and carbon", "A metal"], 0, "Neutralisation: acid + alkali → salt + water.", "This reaction is called neutralisation."),
  g10sc.mcq("m2", "Which pH is neutral?", ["1", "7", "10", "14"], 1, "pH 7 is neutral; below 7 is acidic and above 7 is alkaline.", "Pure water has this pH."),
  g10sc.mcq("m3", "What does a catalyst do?", ["Slows a reaction and is used up", "Changes the products", "Speeds up a reaction without being used up", "Stops a reaction"], 2, "A catalyst speeds up a reaction by lowering the activation energy and is not used up.", "Enzymes are biological examples."),
  g10sc.mcq("m4", "In an exothermic reaction, the temperature of the surroundings...", ["falls", "stays the same", "rises", "becomes zero"], 2, "Exothermic reactions release energy to the surroundings, so the temperature rises.", "'Exo' means out.", "hard"),
  g10sc.mcq("m5", "Which test shows that carbon dioxide is present?", ["A glowing splint relights", "A squeaky pop with a lit splint", "It bleaches damp litmus paper", "It turns limewater milky"], 3, "Carbon dioxide turns limewater milky (cloudy). The others test for oxygen, hydrogen and chlorine.", "Think limewater.", "hard"),
  g10sc.blank("b1", "Hydrogen gas burns with a squeaky ____ when a lit splint is held near it.", ["pop"], "The squeaky pop test shows hydrogen is present.", "It is a short, sharp sound."),
  g10sc.blank("b2", "Atoms are not created or destroyed in a reaction, so the total ____ stays the same.", ["mass"], "This is the law of conservation of mass.", "It is measured in grams."),
  g10sc.short("s1", "What colour does universal indicator turn in a strong acid?", ["red"], "Strong acids (pH 0–2) turn universal indicator red.", "Think of the warm end of the colour scale."),
  g10sc.short("s2", "What is the name for a reaction in which a fuel burns in oxygen?", ["combustion", "burning", "oxidation", "oxidisation", "oxidization"], "Burning a fuel in oxygen is combustion, a type of oxidation.", "It begins with 'comb'."),

  // Science · Electricity
  g10se.mcq("m1", "What is the unit of resistance?", ["Volt", "Amp", "Ohm", "Watt"], 2, "Resistance is measured in ohms (Ω).", "Its symbol is Ω."),
  g10se.mcq("m2", "Power = current × ...", ["resistance", "voltage", "time", "charge"], 1, "P = I × V: power equals current times voltage.", "P = I V."),
  g10se.mcq("m3", "How is an ammeter connected in a circuit?", ["In series", "In parallel", "It is not connected", "Across the battery only"], 0, "An ammeter is placed in series so all the current flows through it.", "Current must pass through it."),
  g10se.mcq("m4", "Two 3 Ω resistors are connected in series. What is the total resistance?", ["1.5 Ω", "3 Ω", "6 Ω", "9 Ω"], 2, "In series, resistances add: 3 + 3 = 6 Ω.", "Series resistances add up.", "hard"),
  g10se.mcq("m5", "A 2 kW heater is used for 3 hours. How much energy does it transfer?", ["6 kWh", "5 kWh", "0.67 kWh", "1.5 kWh"], 0, "Energy = power × time = 2 kW × 3 h = 6 kWh.", "Multiply power by time.", "hard"),
  g10se.blank("b1", "A voltmeter is connected in ____ with a component.", ["parallel"], "Voltmeters go in parallel to measure the potential difference across a component.", "It goes across the component, not in line."),
  g10se.blank("b2", "Power (W) = voltage (V) × ____ (A)", ["current"], "P = V × I, where I is current in amps.", "It is measured in amps."),
  g10se.short("s1", "A 230 V kettle draws a current of 10 A. What is its power in watts?", ["2300"], "P = V × I = 230 × 10 = 2300 W.", "Multiply voltage by current."),
  g10se.short("s2", "If the resistance in a circuit increases and the voltage stays the same, what happens to the current?", ["decrease", "decreases", "goes down", "falls", "less", "lower", "smaller", "drops", "reduce"], "I = V ÷ R, so a larger resistance means a smaller current.", "Rearrange V = I × R for I."),

  // Science · Genetics
  g10sg.mcq("m1", "Where is DNA found in a human cell?", ["Cell wall", "Nucleus", "Vacuole", "Cell membrane"], 1, "DNA is stored in chromosomes inside the nucleus.", "The control centre of the cell."),
  g10sg.mcq("m2", "An organism with two identical alleles for a gene (BB or bb) is...", ["homozygous", "heterozygous", "recessive only", "a mutation"], 0, "'Homo' means same: two identical alleles.", "'Homo' means same."),
  g10sg.mcq("m3", "How many chromosomes are in a normal human body cell?", ["23", "46", "44", "92"], 1, "Body cells have 46 chromosomes in 23 pairs.", "23 pairs."),
  g10sg.mcq("m4", "Bb × bb. What fraction of the offspring are expected to show the recessive trait?", ["0", "1/4", "1/2", "3/4"], 2, "The Punnett square gives Bb, Bb, bb, bb, so half are bb.", "Draw a Punnett square.", "hard"),
  g10sg.mcq("m5", "What is a mutation?", ["A change in the DNA sequence", "A type of cell division", "A dominant allele", "A new species"], 0, "A mutation is a change in the base sequence of DNA.", "It changes the genetic code.", "hard"),
  g10sg.blank("b1", "The observable characteristics produced by genes are called the ____.", ["phenotype"], "The phenotype is what you can see, such as eye colour.", "Pheno… what you see."),
  g10sg.blank("b2", "The combination of alleles an organism has, such as Bb, is its ____.", ["genotype"], "The genotype is the pair of alleles; the phenotype is the result.", "Geno… the genes."),
  g10sg.short("s1", "What are the sex chromosomes of a typical human female?", ["xx"], "Females usually have XX; males usually have XY.", "Two of the same letter."),
  g10sg.short("s2", "Which scientist is known for experiments on inheritance in pea plants?", ["mendel"], "Gregor Mendel studied pea plants and discovered patterns of inheritance.", "He was a monk in the 1800s."),

  // English · Essay writing
  g10ee.mcq("m1", "What should an essay conclusion do?", ["Introduce a brand new argument", "Sum up the main points and restate the thesis", "List your sources only", "Copy the introduction word for word"], 1, "A conclusion pulls the argument together and restates the thesis in a fresh way.", "It wraps things up."),
  g10ee.mcq("m2", "Which is the strongest piece of evidence?", ["'Everyone knows this is true.'", "'My friend thinks so.'", "'A 2023 survey of 2,000 students found 68% felt less stressed.'", "'It is obvious.'"], 2, "Specific, sourced statistics are stronger than opinion or assumption.", "Look for something specific and checkable."),
  g10ee.mcq("m3", "Which word best introduces a rebuttal to a counter-argument?", ["Firstly", "Nevertheless", "For example", "In conclusion"], 1, "'Nevertheless' signals that you are pushing back against the point you just described.", "It means 'in spite of that'."),
  g10ee.mcq("m4", "What is a discursive essay?", ["It tells a story", "It describes a place", "It is a poem", "It explores different sides of an issue"], 3, "A discursive essay discusses several viewpoints before reaching a balanced conclusion.", "Think 'discuss'.", "hard"),
  g10ee.mcq("m5", "Which is a rhetorical question?", ["What time is it?", "Can we really ignore the suffering of millions?", "Where is the library?", "Is it raining?"], 1, "A rhetorical question is asked for effect, not for an answer.", "Which one is asked to make you think?", "hard"),
  g10ee.blank("b1", "In PEEL, the final L stands for ____.", ["link"], "PEEL: Point, Evidence, Explain, Link back to the question.", "It connects back to the question."),
  g10ee.blank("b2", "An argument against your own view is called a ____.", ["counter-argument", "counterargument", "counter argument", "counterclaim", "counter-claim"], "Addressing a counter-argument makes your essay more convincing.", "It counters your argument."),
  g10ee.short("s1", "What does the first P in PEEL stand for?", ["point"], "PEEL starts with a clear Point.", "What you are arguing."),
  g10ee.short("s2", "Name one persuasive technique.", ["rhetorical question", "statistic", "emotive language", "repetition", "rule of three", "anecdote", "expert opinion", "direct address", "exaggeration", "hyperbole", "fact", "imperative", "flattery", "alliteration"], "Common techniques include rhetorical questions, statistics, emotive language and the rule of three.", "Think AFOREST."),

  // English · Macbeth
  g10em.mcq("m1", "Who is the King of Scotland at the start of Macbeth?", ["Banquo", "Duncan", "Macduff", "Malcolm"], 1, "Duncan is king at the start; Macbeth murders him in Act 2.", "Macbeth murders him."),
  g10em.mcq("m2", "What do the witches predict for Banquo?", ["He will be king", "He will die in battle", "His descendants will be kings", "He will be Thane of Cawdor"], 2, "The witches say Banquo will 'get kings, though thou be none'.", "It is about his children."),
  g10em.mcq("m3", "What does Lady Macbeth try to wash from her hands while sleepwalking?", ["Mud", "Blood", "Ink", "Paint"], 1, "She imagines blood on her hands, a symbol of her guilt.", "A symbol of guilt."),
  g10em.mcq("m4", "Who kills Macbeth at the end of the play?", ["Banquo", "Malcolm", "Macduff", "Fleance"], 2, "Macduff, who was 'from his mother's womb untimely ripped', kills Macbeth.", "He was not 'of woman born' in the usual way.", "hard"),
  g10em.mcq("m5", "What does Macbeth see before he murders Duncan?", ["A dagger", "A ghost", "A crown", "A cauldron"], 0, "Macbeth sees an imaginary dagger: 'Is this a dagger which I see before me'.", "It points him towards Duncan's room.", "hard"),
  g10em.blank("b1", "At the banquet, Macbeth sees the ghost of ____.", ["banquo"], "Banquo's ghost appears at the banquet after Macbeth has him murdered.", "Macbeth's former friend."),
  g10em.blank("b2", "'Out, damned ____!' says Lady Macbeth while sleepwalking.", ["spot"], "She is trying to rub out an imaginary spot of blood.", "A small mark."),
  g10em.short("s1", "Name one of Duncan's sons who flees after the murder.", ["malcolm", "donalbain"], "Malcolm flees to England and Donalbain to Ireland.", "One later becomes king."),
  g10em.short("s2", "Whose son, Fleance, escapes the murderers?", ["banquo"], "Banquo is killed but his son Fleance escapes.", "Macbeth fears this man's descendants."),

  // English · Language analysis
  g10el.mcq("m1", "What is alliteration?", ["Repeating the same starting sound in nearby words", "A comparison using like or as", "An exaggeration", "A word that sounds like its meaning"], 0, "Alliteration repeats initial sounds, e.g. 'big brown bear'.", "Look at the first letters."),
  g10el.mcq("m2", "'Buzz', 'crash' and 'sizzle' are examples of...", ["metaphor", "onomatopoeia", "alliteration", "oxymoron"], 1, "Onomatopoeia is when a word sounds like what it describes.", "They sound like their meaning."),
  g10el.mcq("m3", "'I've told you a million times' is an example of...", ["simile", "personification", "sibilance", "hyperbole"], 3, "Hyperbole is deliberate exaggeration for effect.", "Is it really a million?"),
  g10el.mcq("m4", "What is an oxymoron?", ["A long sentence", "A question that needs no answer", "Two contradictory words together, e.g. 'deafening silence'", "A repeated sound"], 2, "An oxymoron places opposites side by side, like 'deafening silence'.", "Look for opposites.", "hard"),
  g10el.mcq("m5", "What is pathetic fallacy?", ["When the weather reflects the characters' feelings or the mood", "When a character tells a lie", "When the writer uses a list", "When a word is repeated"], 0, "Pathetic fallacy uses weather or setting to mirror emotions, e.g. a storm during conflict.", "Think about stormy scenes.", "hard"),
  g10el.blank("b1", "'The silent, slithering snake' repeats the 's' sound. This is called ____.", ["sibilance", "alliteration"], "Repeated 's' sounds are sibilance, a type of alliteration.", "It hisses."),
  g10el.blank("b2", "A comparison saying something IS something else is a ____.", ["metaphor"], "A metaphor states one thing is another, e.g. 'the classroom was a zoo'.", "No 'like' or 'as'."),
  g10el.short("s1", "Name the technique: 'as brave as a lion'.", ["simile"], "It compares using 'as', so it is a simile.", "Look for 'like' or 'as'."),
  g10el.short("s2", "Name the technique: 'The thunder grumbled angrily.'", ["personification"], "Grumbling angrily is human behaviour given to thunder.", "Is the thunder acting like a person?"),
];

export const EXTRA_QUESTIONS: Question[] = [...GRADE_5, ...GRADE_7, ...GRADE_10];
