import type { Grade, MarkPoint, Question } from "../types";

/**
 * WRITTEN QUESTIONS: fill in the blank, short answer and long answer
 * -------------------------------------------------------------------
 * One of each type per topic (27 topics, 81 questions). They sit next to the
 * multiple-choice bank in curriculum.ts and go through the same team review:
 *
 * - blank: `accept` lists every answer that counts. Numbers are compared by
 *   value unless `exact` is set; small spelling slips in long words are forgiven.
 * - short: `accept` phrases (any one must appear), or `points` for open answers.
 * - long:  `points` are the key ideas a good answer mentions. `minPoints` of them
 *   (and `minWords`) are needed for the answer to count as correct. Phrases may
 *   be word stems, e.g. "evaporat" matches evaporate / evaporation.
 *
 * Marking rules live in src/lib/questions.ts.
 */

type Subject = "math" | "science" | "english";

interface Base {
  id: string;
  grade: Grade;
  subjectId: Subject;
  topic: string;
  prompt: string;
  explanation: string;
  hint: string;
}

const blank = (b: Base & { accept: string[]; exact?: boolean }): Question => ({
  ...b,
  type: "blank",
  difficulty: "core",
});

const short = (b: Base & { accept?: string[]; points?: MarkPoint[]; minPoints?: number; minWords?: number; exact?: boolean; modelAnswer?: string }): Question => ({
  ...b,
  type: "short",
  difficulty: "core",
});

const long = (b: Base & { points: MarkPoint[]; minPoints: number; minWords: number; modelAnswer: string }): Question => ({
  ...b,
  type: "long",
  difficulty: b.grade === 5 ? "core" : "hard",
});

const p = (label: string, ...any: string[]): MarkPoint => ({ label, any });

export const WRITTEN_QUESTIONS: Question[] = [
  /* ---------------------------------- GRADE 5 --------------------------------- */
  // Mathematics · Fractions
  blank({
    id: "w5-mf-blank", grade: 5, subjectId: "math", topic: "Fractions",
    prompt: "3/4 of a pizza is left. The fraction that has been eaten is ____.",
    accept: ["1/4", "one quarter", "a quarter", "quarter", "one fourth"],
    explanation: "The whole pizza is 4/4. 4/4 − 3/4 = 1/4 has been eaten.",
    hint: "The whole pizza is 4 quarters.",
  }),
  short({
    id: "w5-mf-short", grade: 5, subjectId: "math", topic: "Fractions",
    prompt: "What is 1/5 + 2/5? Write your answer as a fraction.",
    accept: ["3/5"],
    explanation: "The bottom numbers are the same, so add the top numbers: 1 + 2 = 3, giving 3/5.",
    hint: "When the bottom numbers match, only add the top numbers.",
  }),
  long({
    id: "w5-mf-long", grade: 5, subjectId: "math", topic: "Fractions",
    prompt: "Sam says 1/8 is bigger than 1/4 because 8 is bigger than 4. Explain why Sam is wrong.",
    points: [
      p("The whole is cut into more pieces", "more piece", "more part", "more slice", "8 piece", "eight piece", "cut into 8"),
      p("So each piece is smaller", "smaller", "less", "tinier"),
      p("Talks about the bottom number (denominator)", "bottom number", "denominator", "divided"),
    ],
    minPoints: 2, minWords: 10,
    modelAnswer: "The bottom number tells you how many pieces the whole is cut into. 1/8 means the whole is cut into 8 pieces, so each piece is smaller than a quarter. So 1/4 is bigger than 1/8.",
    explanation: "A bigger denominator means more, smaller pieces of the same whole.",
    hint: "Imagine one pizza cut into 4 slices and another cut into 8.",
  }),

  // Mathematics · Multiplication & division
  blank({
    id: "w5-mm-blank", grade: 5, subjectId: "math", topic: "Multiplication & division",
    prompt: "7 × 8 = ____",
    accept: ["56"],
    explanation: "7 × 8 = 56. A trick: 5, 6, 7, 8 → 56 = 7 × 8.",
    hint: "Try 7 × 4 = 28, then double it.",
  }),
  short({
    id: "w5-mm-short", grade: 5, subjectId: "math", topic: "Multiplication & division",
    prompt: "24 stickers are shared equally between 4 friends. How many stickers does each friend get?",
    accept: ["6", "six"],
    explanation: "24 ÷ 4 = 6, because 4 × 6 = 24.",
    hint: "Which number times 4 makes 24?",
  }),
  long({
    id: "w5-mm-long", grade: 5, subjectId: "math", topic: "Multiplication & division",
    prompt: "Explain how you could work out 6 × 15 in your head.",
    points: [
      p("Split 15 into 10 and 5 (or similar)", "10 and 5", "ten and five", "6 x 10", "6 times 10", "10 x 6", "partition", "split"),
      p("6 × 10 = 60", "60", "sixty"),
      p("6 × 5 = 30", "30", "thirty"),
      p("Add the parts to get 90", "90", "ninety"),
    ],
    minPoints: 3, minWords: 10,
    modelAnswer: "Split 15 into 10 and 5. 6 × 10 = 60 and 6 × 5 = 30. Add them together: 60 + 30 = 90.",
    explanation: "Splitting a number into tens and ones makes mental multiplication easier.",
    hint: "15 is the same as 10 + 5.",
  }),

  // Mathematics · Area & perimeter
  blank({
    id: "w5-ma-blank", grade: 5, subjectId: "math", topic: "Area & perimeter",
    prompt: "A rectangle is 5 cm long and 3 cm wide. Its area is ____ square centimetres.",
    accept: ["15"],
    explanation: "Area of a rectangle = length × width = 5 × 3 = 15 cm².",
    hint: "Area means length times width.",
  }),
  short({
    id: "w5-ma-short", grade: 5, subjectId: "math", topic: "Area & perimeter",
    prompt: "A square has sides of 4 m. What is its perimeter?",
    accept: ["16", "16 m", "16 metres"],
    explanation: "Perimeter is the distance around: 4 + 4 + 4 + 4 = 16 m.",
    hint: "A square has 4 equal sides. Add them all.",
  }),
  long({
    id: "w5-ma-long", grade: 5, subjectId: "math", topic: "Area & perimeter",
    prompt: "Explain the difference between area and perimeter. Use a rectangle as an example.",
    points: [
      p("Perimeter is the distance around the outside", "around", "outside", "edge", "border", "boundary"),
      p("Area is the space inside", "inside", "cover", "surface", "space"),
      p("Perimeter: add the sides", "add", "plus", "sum", "total of the sides"),
      p("Area: multiply length by width", "multiply", "times", "x"),
    ],
    minPoints: 3, minWords: 15,
    modelAnswer: "Perimeter is the distance around the outside of a shape, so you add all the sides. Area is the space inside, so for a rectangle you multiply length by width. A 5 cm by 3 cm rectangle has a perimeter of 16 cm and an area of 15 cm².",
    explanation: "Perimeter is measured in cm, area in square cm (cm²).",
    hint: "Think of a fence (around) and a carpet (inside).",
  }),

  // Science · Plants
  blank({
    id: "w5-sp-blank", grade: 5, subjectId: "science", topic: "Plants",
    prompt: "Plants make their own food in their leaves using sunlight. This process is called ____.",
    accept: ["photosynthesis"],
    explanation: "Photosynthesis uses light, water and carbon dioxide to make food (sugar) and oxygen.",
    hint: "It starts with \"photo\", which means light.",
  }),
  short({
    id: "w5-sp-short", grade: 5, subjectId: "science", topic: "Plants",
    prompt: "Name the part of a plant that takes in water from the soil.",
    accept: ["roots", "root"],
    explanation: "Roots take in water and minerals from the soil and hold the plant in place.",
    hint: "It is the part under the ground.",
  }),
  long({
    id: "w5-sp-long", grade: 5, subjectId: "science", topic: "Plants",
    prompt: "Describe three things a plant needs to grow well, and say why one of them is important.",
    points: [
      p("Water", "water"),
      p("Light", "light", "sun"),
      p("Air / carbon dioxide", "air", "carbon dioxide", "co2"),
      p("Nutrients from soil", "soil", "nutrient", "mineral"),
      p("Says why one is needed", "because", "so that", "so it", "helps", "needed", "needs it"),
    ],
    minPoints: 3, minWords: 15,
    modelAnswer: "A plant needs water, light and air. It also takes nutrients from the soil. Light is important because the leaves use it to make food by photosynthesis.",
    explanation: "Plants need water, light, air (carbon dioxide), nutrients and the right temperature.",
    hint: "Think about what you give a plant on a windowsill.",
  }),

  // Science · Water cycle
  blank({
    id: "w5-sw-blank", grade: 5, subjectId: "science", topic: "Water cycle",
    prompt: "When water vapour cools and turns back into tiny droplets that form clouds, it is called ____.",
    accept: ["condensation"],
    explanation: "Condensation is gas turning into liquid when it cools.",
    hint: "It is what happens on a cold window.",
  }),
  short({
    id: "w5-sw-short", grade: 5, subjectId: "science", topic: "Water cycle",
    prompt: "What is the name for water falling from clouds as rain, snow or hail?",
    accept: ["precipitation"],
    explanation: "Any water falling from clouds is called precipitation.",
    hint: "It begins with \"pre\".",
  }),
  long({
    id: "w5-sw-long", grade: 5, subjectId: "science", topic: "Water cycle",
    prompt: "Explain the water cycle in order, starting with water in the sea.",
    points: [
      p("The sun heats the water", "sun", "heat", "warm"),
      p("Evaporation", "evaporat"),
      p("Condensation forms clouds", "condens", "cloud"),
      p("Precipitation (rain, snow)", "precipitat", "rain", "snow"),
      p("Water collects and flows back", "collect", "river", "back to the sea", "runs", "flow"),
    ],
    minPoints: 3, minWords: 15,
    modelAnswer: "The sun heats water in the sea and it evaporates into water vapour. The vapour cools and condenses into clouds. Water falls as rain or snow (precipitation), then collects in rivers and flows back to the sea.",
    explanation: "Evaporation → condensation → precipitation → collection, again and again.",
    hint: "Use the words evaporation, condensation and precipitation.",
  }),

  // Science · Forces & magnets
  blank({
    id: "w5-sf-blank", grade: 5, subjectId: "science", topic: "Forces & magnets",
    prompt: "A magnet has two ends called the north pole and the ____ pole.",
    accept: ["south"],
    explanation: "Every magnet has a north pole and a south pole.",
    hint: "It is the opposite of north.",
  }),
  short({
    id: "w5-sf-short", grade: 5, subjectId: "science", topic: "Forces & magnets",
    prompt: "Name a force that slows down a moving bicycle.",
    accept: ["friction", "air resistance", "drag"],
    explanation: "Friction between the tyres and the road, and air resistance, both slow a bicycle down.",
    hint: "It happens when two surfaces rub together.",
  }),
  long({
    id: "w5-sf-long", grade: 5, subjectId: "science", topic: "Forces & magnets",
    prompt: "Explain what happens when you bring two magnets together, first north pole to north pole, then north pole to south pole.",
    points: [
      p("Same poles repel (push apart)", "repel", "push"),
      p("Different poles attract (pull together)", "attract", "pull", "stick"),
      p("Names like / same poles", "same", "like poles", "north and north", "north to north", "two norths"),
      p("Names opposite / different poles", "opposite", "different", "unlike", "north and south", "north to south"),
    ],
    minPoints: 3, minWords: 12,
    modelAnswer: "North to north, the magnets push apart because the same poles repel. North to south, they pull together because opposite poles attract.",
    explanation: "Like poles repel; unlike poles attract.",
    hint: "Think \"opposites attract\".",
  }),

  // English · Punctuation
  blank({
    id: "w5-ep-blank", grade: 5, subjectId: "english", topic: "Punctuation",
    prompt: "Type the missing punctuation mark: \"Where are you going____\"",
    accept: ["?", "question mark"],
    explanation: "It is a question, so it ends with a question mark.",
    hint: "Is the sentence asking something?",
  }),
  short({
    id: "w5-ep-short", grade: 5, subjectId: "english", topic: "Punctuation",
    prompt: "Use an apostrophe to show who owns it: \"the bag belonging to Tom\"",
    accept: ["tom's bag"],
    exact: true,
    explanation: "Add 's to the owner: Tom's bag.",
    hint: "Put the apostrophe after the owner's name.",
  }),
  long({
    id: "w5-ep-long", grade: 5, subjectId: "english", topic: "Punctuation",
    prompt: "Explain when we use a full stop, a question mark and an exclamation mark. Give an example of one.",
    points: [
      p("Full stop ends a statement", "full stop", "statement", "telling"),
      p("Question mark ends a question", "question", "ask"),
      p("Exclamation mark shows strong feeling", "exclamation", "strong feeling", "surprise", "shout", "excite", "angry"),
      p("Gives an example", "example", "for instance", "like", "?", "!"),
    ],
    minPoints: 3, minWords: 15,
    modelAnswer: "A full stop ends a statement, like \"I like apples.\" A question mark ends a question. An exclamation mark shows a strong feeling, for example \"Watch out!\"",
    explanation: "Every sentence ends with one of these three marks.",
    hint: "Think: telling, asking or shouting?",
  }),

  // English · Reading detective
  blank({
    id: "w5-er-blank", grade: 5, subjectId: "english", topic: "Reading detective",
    prompt: "\"Mia grabbed her umbrella and raincoat before leaving.\" The weather outside was probably ____.",
    accept: ["rainy", "raining", "wet", "rain", "stormy"],
    explanation: "The umbrella and raincoat are clues that it was raining.",
    hint: "What would you need an umbrella for?",
  }),
  short({
    id: "w5-er-short", grade: 5, subjectId: "english", topic: "Reading detective",
    prompt: "\"Leo's eyes filled with tears as he waved goodbye to his best friend.\" How does Leo feel?",
    accept: ["sad", "upset", "unhappy", "heartbroken", "miserable", "sorrowful"],
    explanation: "Tears and saying goodbye to a best friend show that Leo is sad.",
    hint: "Look at the clue about his eyes.",
  }),
  long({
    id: "w5-er-long", grade: 5, subjectId: "english", topic: "Reading detective",
    prompt: "\"The old house was silent. Dust covered every shelf, and a cold wind whistled through a broken window.\" What clues tell you nobody has lived there for a long time? Use the text.",
    points: [
      p("Dust on the shelves", "dust"),
      p("The broken window", "broken", "window"),
      p("It is silent", "silent", "quiet"),
      p("Cold wind", "cold", "wind"),
      p("Explains what the clue shows", "because", "shows", "tells", "suggest", "means"),
    ],
    minPoints: 3, minWords: 15,
    modelAnswer: "Dust covers every shelf, which shows nobody has cleaned for a long time. The window is broken and nobody fixed it, and the house is silent, so nobody is there.",
    explanation: "Good readers use clues in the text to work out things the writer does not say.",
    hint: "Find two things that would not happen if people lived there.",
  }),

  // English · Descriptive writing
  blank({
    id: "w5-ed-blank", grade: 5, subjectId: "english", topic: "Descriptive writing",
    prompt: "An adjective describes a noun. In \"the fluffy cat\", the adjective is ____.",
    accept: ["fluffy"],
    explanation: "\"Fluffy\" describes the cat (the noun).",
    hint: "Which word tells you what the cat is like?",
  }),
  short({
    id: "w5-ed-short", grade: 5, subjectId: "english", topic: "Descriptive writing",
    prompt: "Write a simile to describe the sun. Use \"like\" or \"as\".",
    points: [p("Uses \"like\" or \"as\"", "like", "as"), p("Describes the sun", "sun")],
    minPoints: 2, minWords: 4,
    modelAnswer: "The sun was like a golden coin in the sky.",
    explanation: "A simile compares two things using \"like\" or \"as\".",
    hint: "The sun is as ____ as a ____.",
  }),
  long({
    id: "w5-ed-long", grade: 5, subjectId: "english", topic: "Descriptive writing",
    prompt: "Describe a busy market in 3–4 sentences. Use at least two senses (sight, sound, smell, taste or touch).",
    points: [
      p("Sight", "see", "saw", "colour", "color", "bright", "look", "red", "green", "yellow"),
      p("Sound", "hear", "sound", "shout", "noise", "loud", "call", "chatter"),
      p("Smell", "smell", "scent", "aroma"),
      p("Taste", "taste", "sweet", "spicy", "salty", "sour"),
      p("Touch", "touch", "feel", "rough", "soft", "sticky", "warm"),
    ],
    minPoints: 2, minWords: 25,
    modelAnswer: "The market was full of bright red tomatoes and yellow bananas. Sellers shouted prices over the loud chatter of the crowd. The sweet smell of fresh bread drifted past me.",
    explanation: "Using the senses helps the reader imagine the place.",
    hint: "What can you see, hear and smell at a market?",
  }),

  /* ---------------------------------- GRADE 7 --------------------------------- */
  // Mathematics · Fractions & decimals
  blank({
    id: "w7-mf-blank", grade: 7, subjectId: "math", topic: "Fractions & decimals",
    prompt: "Write 3/5 as a decimal: ____",
    accept: ["0.6", ".6"],
    exact: true,
    explanation: "3/5 = 6/10 = 0.6.",
    hint: "Make the denominator 10.",
  }),
  short({
    id: "w7-mf-short", grade: 7, subjectId: "math", topic: "Fractions & decimals",
    prompt: "Work out 2/3 + 1/6. Give your answer in its simplest form.",
    accept: ["5/6"],
    exact: true,
    explanation: "2/3 = 4/6, and 4/6 + 1/6 = 5/6, which cannot be simplified.",
    hint: "Change 2/3 into sixths first.",
  }),
  long({
    id: "w7-mf-long", grade: 7, subjectId: "math", topic: "Fractions & decimals",
    prompt: "Explain why 2/3 is the same as 8/12. Use the idea of equivalent fractions.",
    points: [
      p("Multiply", "multiply", "multiplied", "times", "x 4", "scale"),
      p("By 4", "4", "four"),
      p("Top and bottom by the same number", "top and bottom", "numerator and denominator", "both"),
      p("Same value (equivalent)", "equivalent", "same value", "same amount", "equal", "same size"),
    ],
    minPoints: 3, minWords: 15,
    modelAnswer: "Multiply the numerator and denominator of 2/3 by 4: 2 × 4 = 8 and 3 × 4 = 12. Because both are multiplied by the same number, 8/12 is an equivalent fraction with the same value as 2/3.",
    explanation: "Multiplying top and bottom by the same number keeps the value the same.",
    hint: "What do you multiply 3 by to get 12?",
  }),

  // Mathematics · Ratios & proportion
  blank({
    id: "w7-mr-blank", grade: 7, subjectId: "math", topic: "Ratios & proportion",
    prompt: "Simplify the ratio 12 : 18 = 2 : ____",
    accept: ["3"],
    explanation: "Divide both parts by 6: 12 ÷ 6 = 2 and 18 ÷ 6 = 3.",
    hint: "What is the highest number that divides 12 and 18?",
  }),
  short({
    id: "w7-mr-short", grade: 7, subjectId: "math", topic: "Ratios & proportion",
    prompt: "Share 20 sweets in the ratio 3 : 2. How many sweets are in the larger share?",
    accept: ["12"],
    explanation: "3 + 2 = 5 parts, so 1 part = 20 ÷ 5 = 4. The larger share is 3 × 4 = 12.",
    hint: "Add the parts of the ratio first.",
  }),
  long({
    id: "w7-mr-long", grade: 7, subjectId: "math", topic: "Ratios & proportion",
    prompt: "A recipe for 4 people uses 200 g of flour. Explain how to find the flour needed for 10 people.",
    points: [
      p("Find the amount for one person (50 g)", "50", "one person", "1 person", "per person", "divide by 4"),
      p("Multiply up for 10 people (or × 2.5)", "multiply", "times", "x 10", "2.5"),
      p("Answer: 500 g", "500"),
    ],
    minPoints: 2, minWords: 12,
    modelAnswer: "Divide by 4 to find the flour for one person: 200 ÷ 4 = 50 g. Then multiply by 10: 50 × 10 = 500 g of flour.",
    explanation: "The unitary method: find one, then scale up.",
    hint: "How much flour does one person need?",
  }),

  // Mathematics · Algebra basics
  blank({
    id: "w7-ma-blank", grade: 7, subjectId: "math", topic: "Algebra basics",
    prompt: "Solve: x + 7 = 12, so x = ____",
    accept: ["5"],
    explanation: "Subtract 7 from both sides: x = 12 − 7 = 5.",
    hint: "Do the opposite of adding 7.",
  }),
  short({
    id: "w7-ma-short", grade: 7, subjectId: "math", topic: "Algebra basics",
    prompt: "Simplify 3a + 2b + 4a.",
    accept: ["7a + 2b", "2b + 7a"],
    exact: true,
    explanation: "Collect like terms: 3a + 4a = 7a. The b term stays: 7a + 2b.",
    hint: "Only add terms with the same letter.",
  }),
  long({
    id: "w7-ma-long", grade: 7, subjectId: "math", topic: "Algebra basics",
    prompt: "Explain the steps to solve 2(x + 3) = 14.",
    points: [
      p("Expand the bracket or divide both sides by 2", "expand", "2x + 6", "divide", "x + 3 = 7"),
      p("Subtract to get x alone", "subtract", "minus", "take away", "take 6", "take 3", "- 6", "- 3"),
      p("Do the same to both sides", "both sides", "each side", "same to both"),
      p("Answer: x = 4", "x = 4", "x is 4", "answer is 4", "equals 4"),
    ],
    minPoints: 3, minWords: 12,
    modelAnswer: "Divide both sides by 2 to get x + 3 = 7. Then subtract 3 from both sides, so x = 4. Check: 2(4 + 3) = 14.",
    explanation: "Undo the operations in reverse order, doing the same to both sides.",
    hint: "What is 14 ÷ 2?",
  }),

  // Science · Cells
  blank({
    id: "w7-sc-blank", grade: 7, subjectId: "science", topic: "Cells",
    prompt: "The part of a cell that controls its activities and contains genetic material is the ____.",
    accept: ["nucleus"],
    explanation: "The nucleus contains DNA and controls the cell.",
    hint: "It is often called the control centre.",
  }),
  short({
    id: "w7-sc-short", grade: 7, subjectId: "science", topic: "Cells",
    prompt: "Name one structure found in plant cells but not in animal cells.",
    accept: ["cell wall", "chloroplast", "chloroplasts", "vacuole", "large vacuole", "permanent vacuole"],
    explanation: "Plant cells have a cell wall, chloroplasts and a large permanent vacuole.",
    hint: "Think about what makes plants green and stiff.",
  }),
  long({
    id: "w7-sc-long", grade: 7, subjectId: "science", topic: "Cells",
    prompt: "Compare plant and animal cells. Give two similarities and two differences.",
    points: [
      p("Both have a nucleus", "nucleus"),
      p("Both have a cell membrane", "membrane"),
      p("Both have cytoplasm", "cytoplasm"),
      p("Only plants have a cell wall", "cell wall"),
      p("Only plants have chloroplasts", "chloroplast"),
      p("Only plants have a large vacuole", "vacuole"),
      p("Both have mitochondria", "mitochondri"),
    ],
    minPoints: 4, minWords: 20,
    modelAnswer: "Both plant and animal cells have a nucleus, cytoplasm and a cell membrane. Only plant cells have a cell wall, chloroplasts for photosynthesis and a large permanent vacuole.",
    explanation: "Similarities: nucleus, membrane, cytoplasm, mitochondria. Plant-only: cell wall, chloroplasts, large vacuole.",
    hint: "List what both have first, then what only plants have.",
  }),

  // Science · Forces & motion
  blank({
    id: "w7-sf-blank", grade: 7, subjectId: "science", topic: "Forces & motion",
    prompt: "Speed = distance ÷ ____",
    accept: ["time"],
    explanation: "Speed is how far you travel in a certain time: speed = distance ÷ time.",
    hint: "Speed is measured in metres per second.",
  }),
  short({
    id: "w7-sf-short", grade: 7, subjectId: "science", topic: "Forces & motion",
    prompt: "A car travels 120 km in 2 hours. What is its average speed in km/h?",
    accept: ["60", "60 km/h"],
    explanation: "Speed = 120 ÷ 2 = 60 km/h.",
    hint: "Use speed = distance ÷ time.",
  }),
  long({
    id: "w7-sf-long", grade: 7, subjectId: "science", topic: "Forces & motion",
    prompt: "Explain why a parachute helps a skydiver land safely.",
    points: [
      p("Air resistance (drag) increases", "air resistance", "drag", "friction"),
      p("Because of the large surface area", "surface area", "area", "wider", "bigger"),
      p("The skydiver slows down", "slow", "reduce speed", "lower speed", "decrease"),
      p("Forces balance against weight", "balance", "equal", "terminal", "weight", "gravity"),
    ],
    minPoints: 3, minWords: 15,
    modelAnswer: "The parachute has a large surface area, so air resistance increases a lot. The upward air resistance balances the skydiver's weight at a much lower speed, so they slow down and land safely.",
    explanation: "Bigger surface area → more air resistance → lower terminal velocity.",
    hint: "Which force acts upward on the parachute?",
  }),

  // Science · Ecosystems
  blank({
    id: "w7-se-blank", grade: 7, subjectId: "science", topic: "Ecosystems",
    prompt: "An organism that makes its own food, like grass, is called a ____.",
    accept: ["producer"],
    explanation: "Producers (plants) make food by photosynthesis and start every food chain.",
    hint: "It produces food.",
  }),
  short({
    id: "w7-se-short", grade: 7, subjectId: "science", topic: "Ecosystems",
    prompt: "In the food chain grass → rabbit → fox, what does the fox eat?",
    accept: ["rabbit", "rabbits"],
    explanation: "The arrow points to the eater, so the fox eats the rabbit.",
    hint: "Arrows show where the energy goes.",
  }),
  long({
    id: "w7-se-long", grade: 7, subjectId: "science", topic: "Ecosystems",
    prompt: "In the food chain grass → rabbit → fox, explain what might happen to the rabbits and the grass if all the foxes were removed.",
    points: [
      p("Rabbits increase", "rabbits increase", "more rabbits", "rabbit population increase", "rabbits would increase", "rabbits grow", "rabbits rise", "rabbits go up", "rabbits would go up", "rabbit numbers"),
      p("Because nothing eats them", "no predator", "nothing eats", "not eaten", "no foxes"),
      p("Grass decreases", "less grass", "grass decrease", "grass would decrease", "eat more grass", "eat all the grass", "grass goes down", "grass would go down", "grass gets eaten", "grass would be eaten"),
      p("Rabbits may later starve", "starve", "die", "run out", "not enough food"),
    ],
    minPoints: 3, minWords: 15,
    modelAnswer: "Without foxes, nothing eats the rabbits, so the rabbit population increases. More rabbits eat more grass, so the grass decreases. Later the rabbits may run out of food and some will starve.",
    explanation: "Removing one animal affects every other population in the food chain.",
    hint: "Think about predators and food supply.",
  }),

  // English · Paragraph writing
  blank({
    id: "w7-ep-blank", grade: 7, subjectId: "english", topic: "Paragraph writing",
    prompt: "The first sentence of a paragraph that tells the reader the main idea is called the ____ sentence.",
    accept: ["topic"],
    explanation: "The topic sentence introduces what the paragraph is about.",
    hint: "It tells you the topic.",
  }),
  short({
    id: "w7-ep-short", grade: 7, subjectId: "english", topic: "Paragraph writing",
    prompt: "Name one linking word or phrase you could use to add another point to a paragraph.",
    accept: ["also", "furthermore", "moreover", "in addition", "additionally", "besides", "as well as", "another"],
    explanation: "Adding connectives include also, furthermore, moreover and in addition.",
    hint: "Which words mean \"and another thing\"?",
  }),
  long({
    id: "w7-ep-long", grade: 7, subjectId: "english", topic: "Paragraph writing",
    prompt: "Write a short paragraph (4–5 sentences) arguing that schools should have longer break times. Include a topic sentence, a reason, an example and a concluding sentence.",
    points: [
      p("Clear opinion / topic sentence", "should", "believe", "think", "argue"),
      p("Gives a reason", "because", "since", "as a result", "reason", "this helps"),
      p("Gives an example", "for example", "for instance", "such as"),
      p("Concluding sentence", "in conclusion", "overall", "therefore", "to sum up", "this is why", "that is why"),
      p("Stays on the topic of breaks", "break", "recess"),
    ],
    minPoints: 4, minWords: 40,
    modelAnswer: "Schools should have longer break times. A longer break gives students time to rest, which helps them concentrate in lessons. For example, after running around outside many students return calmer and ready to learn. Therefore, a longer break would help everyone do better in class.",
    explanation: "A strong paragraph: topic sentence → reason → example → conclusion.",
    hint: "Use PEE: Point, Evidence, Explain.",
  }),

  // English · Grammar & punctuation
  blank({
    id: "w7-eg-blank", grade: 7, subjectId: "english", topic: "Grammar & punctuation",
    prompt: "Choose the correct word: They left ____ bags on the bus. (their / there / they're)",
    accept: ["their"],
    exact: true,
    explanation: "\"Their\" shows that the bags belong to them.",
    hint: "Which word shows ownership?",
  }),
  short({
    id: "w7-eg-short", grade: 7, subjectId: "english", topic: "Grammar & punctuation",
    prompt: "Correct this sentence: \"me and Sam goes to the park.\"",
    accept: ["sam and i go to the park", "i and sam go to the park"],
    exact: true,
    modelAnswer: "Sam and I go to the park.",
    explanation: "Use \"I\" for the subject, put the other person first, and use \"go\" for a plural subject.",
    hint: "Two people need \"go\", not \"goes\".",
  }),
  long({
    id: "w7-eg-long", grade: 7, subjectId: "english", topic: "Grammar & punctuation",
    prompt: "Explain the difference between \"its\" and \"it's\". Write one sentence using each.",
    points: [
      p("\"it's\" means it is / it has", "it is", "it has"),
      p("\"its\" shows belonging", "belong", "possess", "owns", "ownership", "possession"),
      p("Mentions the apostrophe / contraction", "apostrophe", "contraction", "short for"),
    ],
    minPoints: 2, minWords: 15,
    modelAnswer: "\"It's\" is short for \"it is\" or \"it has\", and the apostrophe shows missing letters: It's raining. \"Its\" shows something belongs to it: The dog wagged its tail.",
    explanation: "If you can say \"it is\", use it's. Otherwise use its.",
    hint: "Try replacing the word with \"it is\".",
  }),

  // English · Reading comprehension
  blank({
    id: "w7-er-blank", grade: 7, subjectId: "english", topic: "Reading comprehension",
    prompt: "\"Despite the rain, the team kept training.\" Here, \"despite\" means ____ (in spite of / because of).",
    accept: ["in spite of"],
    exact: true,
    explanation: "\"Despite\" means the team trained even though it was raining.",
    hint: "Did the rain stop them?",
  }),
  short({
    id: "w7-er-short", grade: 7, subjectId: "english", topic: "Reading comprehension",
    prompt: "\"Aisha checked her watch again and tapped her foot as the bus still did not arrive.\" How is Aisha feeling?",
    accept: ["impatient", "annoyed", "frustrated", "anxious", "worried", "nervous", "restless", "irritated", "stressed"],
    explanation: "Checking her watch again and tapping her foot show impatience.",
    hint: "What do people do when they are waiting too long?",
  }),
  long({
    id: "w7-er-long", grade: 7, subjectId: "english", topic: "Reading comprehension",
    prompt: "\"The village had not seen rain for months. Crops withered in the fields and the well was almost dry. Every evening, people looked hopefully at the sky.\" Explain the problem the village faces and how the writer shows the people's feelings.",
    points: [
      p("The problem is drought / no rain", "drought", "no rain", "not seen rain", "lack of rain", "dry"),
      p("Crops are dying", "crop", "wither", "food"),
      p("Water is running out", "well", "water"),
      p("People feel hopeful / desperate", "hope", "wish", "waiting", "desperate", "worried"),
      p("Refers to the writer's choices", "writer", "shows", "suggests", "word", "phrase"),
    ],
    minPoints: 3, minWords: 25,
    modelAnswer: "The village faces a drought because it has not rained for months, so the crops are withering and the well is almost dry. The writer shows the people's feelings with \"looked hopefully at the sky\", which suggests they are desperate for rain but still hoping.",
    explanation: "Use evidence from the text to support each point.",
    hint: "Quote a phrase that shows how the people feel.",
  }),

  /* --------------------------------- GRADE 10 --------------------------------- */
  // Mathematics · Quadratics
  blank({
    id: "w10-mq-blank", grade: 10, subjectId: "math", topic: "Quadratics",
    prompt: "Factorise: x² + 5x + 6 = (x + 2)(x + ____)",
    accept: ["3"],
    explanation: "2 × 3 = 6 and 2 + 3 = 5, so x² + 5x + 6 = (x + 2)(x + 3).",
    hint: "Find two numbers that multiply to 6 and add to 5.",
  }),
  short({
    id: "w10-mq-short", grade: 10, subjectId: "math", topic: "Quadratics",
    prompt: "Solve x² − 9 = 0. Give both solutions.",
    accept: ["3 and -3", "-3 and 3", "3 or -3", "-3 or 3", "3, -3", "-3, 3", "±3", "+-3", "+/-3"],
    exact: true,
    modelAnswer: "x = 3 or x = −3",
    explanation: "x² = 9, so x = 3 or x = −3 (both square to 9).",
    hint: "A square number has a positive and a negative square root.",
  }),
  long({
    id: "w10-mq-long", grade: 10, subjectId: "math", topic: "Quadratics",
    prompt: "Explain how to solve x² − 5x + 6 = 0 by factorising, and state the solutions.",
    points: [
      p("Factorise into brackets", "factor", "(x - 2)", "(x-2)", "(x - 3)", "(x-3)", "bracket"),
      p("Find numbers that multiply to 6 and add to −5", "multiply to 6", "add to -5", "-2 and -3", "sum", "product"),
      p("Set each bracket equal to zero", "= 0", "equal to zero", "equals zero", "each bracket"),
      p("x = 2", "x = 2", "x=2"),
      p("x = 3", "x = 3", "x=3"),
    ],
    minPoints: 3, minWords: 20,
    modelAnswer: "Find two numbers that multiply to 6 and add to −5: −2 and −3. So x² − 5x + 6 = (x − 2)(x − 3) = 0. Set each bracket equal to zero: x − 2 = 0 or x − 3 = 0, so x = 2 or x = 3.",
    explanation: "If a product is zero, at least one of its factors must be zero.",
    hint: "Which two negative numbers multiply to +6?",
  }),

  // Mathematics · Trigonometry
  blank({
    id: "w10-mt-blank", grade: 10, subjectId: "math", topic: "Trigonometry",
    prompt: "In a right-angled triangle, sin θ = opposite ÷ ____",
    accept: ["hypotenuse"],
    explanation: "SOH: sin = opposite ÷ hypotenuse.",
    hint: "Remember SOH CAH TOA.",
  }),
  short({
    id: "w10-mt-short", grade: 10, subjectId: "math", topic: "Trigonometry",
    prompt: "What is the exact value of cos 60°?",
    accept: ["1/2", "half", "one half"],
    explanation: "cos 60° = 1/2 (= 0.5), from the half-equilateral triangle.",
    hint: "Think of an equilateral triangle cut in half.",
  }),
  long({
    id: "w10-mt-long", grade: 10, subjectId: "math", topic: "Trigonometry",
    prompt: "A 5 m ladder leans against a wall and makes an angle of 60° with the ground. Explain how to find how high up the wall it reaches, and give the answer to 1 decimal place.",
    points: [
      p("Uses sine", "sin", "sine", "soh"),
      p("Height is the opposite side", "opposite"),
      p("Ladder is the hypotenuse", "hypotenuse", "5 m", "5m"),
      p("Answer about 4.3 m", "4.3"),
    ],
    minPoints: 3, minWords: 15,
    modelAnswer: "The ladder is the hypotenuse (5 m) and the height up the wall is opposite the 60° angle, so use sin: height = 5 × sin 60° = 4.33…, which is 4.3 m to 1 d.p.",
    explanation: "Opposite and hypotenuse → use sine.",
    hint: "Label the sides first: opposite, adjacent, hypotenuse.",
  }),

  // Mathematics · Statistics
  blank({
    id: "w10-ms-blank", grade: 10, subjectId: "math", topic: "Statistics",
    prompt: "The ____ is the middle value when the data is put in order.",
    accept: ["median"],
    explanation: "The median is the middle value of ordered data.",
    hint: "Think of the middle of a road (the median strip).",
  }),
  short({
    id: "w10-ms-short", grade: 10, subjectId: "math", topic: "Statistics",
    prompt: "Find the mean of 4, 7, 9 and 10.",
    accept: ["7.5"],
    explanation: "(4 + 7 + 9 + 10) ÷ 4 = 30 ÷ 4 = 7.5.",
    hint: "Add them up, then divide by how many there are.",
  }),
  long({
    id: "w10-ms-long", grade: 10, subjectId: "math", topic: "Statistics",
    prompt: "Explain when the median is a better average to use than the mean. Give an example.",
    points: [
      p("When there are outliers / extreme values", "outlier", "extreme", "very large", "very small", "skew"),
      p("The mean is pulled by them", "mean"),
      p("The median is not affected", "median"),
      p("Gives an example", "example", "for instance", "salar", "house price", "income", "wage"),
    ],
    minPoints: 3, minWords: 20,
    modelAnswer: "The median is better when the data has outliers, because the mean is pulled towards extreme values but the median is not. For example, if four people earn about $500 a week and one earns $10,000, the mean is misleading but the median shows a typical wage.",
    explanation: "The median resists outliers; the mean uses every value.",
    hint: "What happens to the mean if one value is huge?",
  }),

  // Science · Chemical reactions
  blank({
    id: "w10-sc-blank", grade: 10, subjectId: "science", topic: "Chemical reactions",
    prompt: "Balance the equation: 2H₂ + O₂ → ____H₂O",
    accept: ["2"],
    explanation: "4 hydrogen atoms and 2 oxygen atoms on the left make 2H₂O on the right.",
    hint: "Count the oxygen atoms on each side.",
  }),
  short({
    id: "w10-sc-short", grade: 10, subjectId: "science", topic: "Chemical reactions",
    prompt: "Name the gas produced when a metal reacts with an acid.",
    accept: ["hydrogen", "h2"],
    explanation: "Metal + acid → salt + hydrogen. The gas gives a squeaky pop with a lit splint.",
    hint: "It makes a squeaky pop.",
  }),
  long({
    id: "w10-sc-long", grade: 10, subjectId: "science", topic: "Chemical reactions",
    prompt: "Explain how increasing the temperature affects the rate of a reaction, using collision theory.",
    points: [
      p("Particles gain kinetic energy", "energy", "kinetic"),
      p("They move faster", "faster", "move more", "more quickly", "speed"),
      p("They collide more often", "frequen", "more often", "more collisions"),
      p("More collisions have enough energy (activation energy)", "activation", "successful"),
      p("So the rate increases", "rate increase", "faster reaction", "increases the rate", "quicker", "rate of reaction increase"),
    ],
    minPoints: 3, minWords: 25,
    modelAnswer: "At a higher temperature the particles gain kinetic energy and move faster. They collide more often, and more of the collisions have at least the activation energy, so more collisions are successful and the rate of reaction increases.",
    explanation: "Two effects: more frequent collisions and more energetic collisions.",
    hint: "Think about how often and how hard particles collide.",
  }),

  // Science · Electricity
  blank({
    id: "w10-se-blank", grade: 10, subjectId: "science", topic: "Electricity",
    prompt: "Ohm's law: V = I × ____",
    accept: ["r", "resistance"],
    explanation: "Potential difference = current × resistance.",
    hint: "It is measured in ohms.",
  }),
  short({
    id: "w10-se-short", grade: 10, subjectId: "science", topic: "Electricity",
    prompt: "A 12 V battery drives a current of 2 A through a resistor. What is its resistance in ohms?",
    accept: ["6", "6 ohms"],
    explanation: "R = V ÷ I = 12 ÷ 2 = 6 Ω.",
    hint: "Rearrange V = I × R.",
  }),
  long({
    id: "w10-se-long", grade: 10, subjectId: "science", topic: "Electricity",
    prompt: "Compare series and parallel circuits. Explain what happens to the other bulbs if one bulb breaks in each type of circuit.",
    points: [
      p("Series: one path for the current", "one path", "single path", "one loop", "same current"),
      p("Parallel: more than one path / branches", "branch", "more than one path", "separate path", "several paths", "different paths"),
      p("Series: the other bulbs go out", "go out", "goes out", "all go off", "stop working", "turn off", "break the circuit"),
      p("Parallel: the other bulbs stay on", "stay on", "keep working", "still work", "remain on", "still on", "stay lit"),
    ],
    minPoints: 3, minWords: 25,
    modelAnswer: "A series circuit has only one path for the current, so if one bulb breaks the circuit is broken and all the bulbs go out. A parallel circuit has several branches, so if one bulb breaks the current still flows through the other branches and those bulbs stay on.",
    explanation: "Houses are wired in parallel so one broken lamp does not turn everything off.",
    hint: "Count the paths the current can take.",
  }),

  // Science · Genetics
  blank({
    id: "w10-sg-blank", grade: 10, subjectId: "science", topic: "Genetics",
    prompt: "Different versions of the same gene are called ____.",
    accept: ["alleles", "allele"],
    explanation: "Alleles are different forms of a gene, e.g. B (brown) and b (blue).",
    hint: "It starts with \"a\".",
  }),
  short({
    id: "w10-sg-short", grade: 10, subjectId: "science", topic: "Genetics",
    prompt: "B (brown eyes) is dominant over b (blue eyes). What eye colour does a person with genotype Bb have?",
    accept: ["brown"],
    explanation: "One dominant allele is enough, so Bb gives brown eyes.",
    hint: "The dominant allele shows when it is present.",
  }),
  long({
    id: "w10-sg-long", grade: 10, subjectId: "science", topic: "Genetics",
    prompt: "Two parents are both Bb (B = brown, dominant; b = blue, recessive). Using a Punnett square, explain the chance that their child has blue eyes.",
    points: [
      p("Uses a Punnett square / cross", "punnett", "square", "grid", "cross"),
      p("Blue eyes need two recessive alleles", "recessive", "two copies", "two b", "both b", "from each parent"),
      p("Chance is 1 in 4 (25%)", "1 in 4", "25%", "25 %", "one in four", "1/4", "quarter", "0.25"),
      p("Lists the outcomes", "3:1", "3 to 1", "three brown", "3 brown", "3 out of 4", "75%"),
    ],
    minPoints: 3, minWords: 20,
    modelAnswer: "The Punnett square gives BB, Bb, Bb and bb. Blue eyes are recessive, so the child needs two b alleles (bb). That is 1 of the 4 outcomes, so the chance is 1 in 4, or 25%.",
    explanation: "Bb × Bb gives a 3 : 1 ratio of brown to blue.",
    hint: "Draw a 2 × 2 grid with each parent's alleles on the sides.",
  }),

  // English · Essay writing
  blank({
    id: "w10-ee-blank", grade: 10, subjectId: "english", topic: "Essay writing",
    prompt: "The sentence that states the main argument of an essay is called the ____ statement.",
    accept: ["thesis"],
    explanation: "The thesis statement gives the essay's main argument, usually in the introduction.",
    hint: "It starts with \"th\".",
  }),
  short({
    id: "w10-ee-short", grade: 10, subjectId: "english", topic: "Essay writing",
    prompt: "Name one technique for opening an essay introduction strongly.",
    accept: ["hook", "rhetorical question", "question", "quote", "quotation", "statistic", "fact", "anecdote", "bold statement"],
    explanation: "Hooks such as a question, statistic, quotation or anecdote grab the reader's attention.",
    hint: "How do you make a reader want to keep reading?",
  }),
  long({
    id: "w10-ee-long", grade: 10, subjectId: "english", topic: "Essay writing",
    prompt: "Plan an argument essay on \"Homework should be banned\". Outline your thesis, two main points with evidence, a counter-argument and your conclusion.",
    points: [
      p("A clear thesis / position", "thesis", "argue", "position", "believe", "should"),
      p("First main point", "first", "firstly", "point 1", "point one"),
      p("Second main point", "second", "secondly", "furthermore", "point 2", "point two"),
      p("Evidence for points", "evidence", "example", "statistic", "study", "research", "survey"),
      p("Counter-argument", "counter", "however", "although", "opposing", "on the other hand", "critics"),
      p("Conclusion", "conclu", "in summary", "to sum up", "overall"),
    ],
    minPoints: 4, minWords: 35,
    modelAnswer: "Thesis: homework should be limited, not banned. Firstly, too much homework causes stress (evidence: a school survey). Secondly, practice at home helps memory (evidence: research on spaced practice). Counter-argument: some say homework takes away family time; however, short tasks can fix this. Conclusion: set less, better homework.",
    explanation: "Good essays have a clear thesis, evidenced points, a counter-argument and a conclusion that answers the question.",
    hint: "Introduction → point 1 → point 2 → counter-argument → conclusion.",
  }),

  // English · Macbeth
  blank({
    id: "w10-em-blank", grade: 10, subjectId: "english", topic: "Macbeth",
    prompt: "The witches tell Macbeth he will become Thane of Cawdor and later ____.",
    accept: ["king", "king of scotland"],
    explanation: "The witches hail Macbeth as Thane of Glamis, Thane of Cawdor and \"king hereafter\".",
    hint: "It is the highest position in Scotland.",
  }),
  short({
    id: "w10-em-short", grade: 10, subjectId: "english", topic: "Macbeth",
    prompt: "Who persuades Macbeth to murder King Duncan?",
    accept: ["lady macbeth"],
    exact: true,
    explanation: "Lady Macbeth questions his courage and pushes him to kill Duncan.",
    hint: "She is married to him.",
  }),
  long({
    id: "w10-em-long", grade: 10, subjectId: "english", topic: "Macbeth",
    prompt: "How does Shakespeare present ambition in Macbeth? Refer to at least one character and one moment in the play.",
    points: [
      p("Discusses ambition", "ambition", "ambitious"),
      p("Macbeth's ambition", "macbeth"),
      p("Lady Macbeth's role", "lady macbeth"),
      p("The murder of Duncan", "duncan", "murder", "kill"),
      p("The witches' prophecies", "witch", "prophec"),
      p("Ambition leads to guilt or downfall", "guilt", "downfall", "destroy", "consequence", "tragic", "death", "madness"),
    ],
    minPoints: 4, minWords: 35,
    modelAnswer: "Shakespeare presents ambition as dangerous. The witches' prophecy awakens Macbeth's ambition, and Lady Macbeth pushes him to murder Duncan. Their ambition leads to guilt: Lady Macbeth sleepwalks and Macbeth becomes a tyrant, which ends in both their deaths.",
    explanation: "Strong answers link ambition to the characters' choices and the tragic consequences.",
    hint: "Track ambition from the prophecy to the ending.",
  }),

  // English · Language analysis
  blank({
    id: "w10-el-blank", grade: 10, subjectId: "english", topic: "Language analysis",
    prompt: "Giving human qualities to something non-human, as in \"the wind whispered\", is called ____.",
    accept: ["personification"],
    explanation: "Wind cannot really whisper, so this is personification.",
    hint: "It contains the word \"person\".",
  }),
  short({
    id: "w10-el-short", grade: 10, subjectId: "english", topic: "Language analysis",
    prompt: "Name the technique: \"The classroom was a zoo.\"",
    accept: ["metaphor"],
    explanation: "It says the classroom IS a zoo (no \"like\" or \"as\"), so it is a metaphor.",
    hint: "It is not a simile because there is no \"like\" or \"as\".",
  }),
  long({
    id: "w10-el-long", grade: 10, subjectId: "english", topic: "Language analysis",
    prompt: "Analyse the effect of this sentence: \"The city never sleeps; its neon veins pulse through the night.\"",
    points: [
      p("Names personification", "personif"),
      p("Names the metaphor", "metaphor"),
      p("The city seems alive / busy", "alive", "busy", "energy", "lively", "active", "constant", "living"),
      p("Explains the effect on the reader", "effect", "suggest", "creates", "implies", "reader", "conveys", "makes"),
      p("Quotes key words", "neon", "veins", "pulse", "sleep"),
    ],
    minPoints: 3, minWords: 30,
    modelAnswer: "\"Never sleeps\" is personification, suggesting the city is constantly busy. The metaphor \"neon veins\" compares the lit streets to blood vessels, and \"pulse\" makes the city seem alive, so the reader imagines an energetic, living place at night.",
    explanation: "Name the technique, quote the words, then explain the effect.",
    hint: "What does a body with veins and a pulse have that a city does not?",
  }),
];
