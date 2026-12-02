// Creates the database, tables, an admin account and sample quiz data.
// Run with: pnpm seed
import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mysql from 'mysql2/promise';
import bcrypt from 'bcrypt';
import { dbConfig } from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB = process.env.DB_NAME || 'quizbd';
if (!/^[a-zA-Z0-9_]+$/.test(DB)) {
  throw new Error('DB_NAME must contain only letters, numbers, and underscores');
}

// question format: [question, A, B, C, D, correct letter]
const data = {
  Programming: {
    description: 'Web, Python, databases and core coding concepts',
    topics: {
      JavaScript: [
        ['Which keyword declares a block-scoped variable that can be reassigned?', 'var', 'let', 'const', 'static', 'b'],
        ['What does typeof null return?', '"null"', '"undefined"', '"object"', '"number"', 'c'],
        ['Which method adds an element to the end of an array?', 'push()', 'pop()', 'shift()', 'unshift()', 'a'],
        ['What is the result of "5" + 3?', '8', '"53"', 'NaN', 'Error', 'b'],
        ['Which operator checks both value and type?', '==', '=', '===', '!=', 'c'],
        ['Which function converts a JSON string into an object?', 'JSON.stringify()', 'JSON.parse()', 'JSON.object()', 'JSON.convert()', 'b'],
        ['What does "NaN" stand for?', 'No active Number', 'Not a Name', 'Not a Number', 'Null and None', 'c'],
        ['Which array method creates a new array with transformed items?', 'forEach()', 'filter()', 'map()', 'splice()', 'c'],
        ['Which keyword is used to define a function in modern arrow syntax?', '=>', '->', '::', '==>', 'a'],
        ['What is a Promise used for?', 'Styling elements', 'Handling asynchronous operations', 'Declaring classes', 'Looping arrays', 'b'],
      ],
      'HTML & CSS': [
        ['What does HTML stand for?', 'Hyper Text Markup Language', 'High Tech Modern Language', 'Hyperlinks and Text Markup Language', 'Home Tool Markup Language', 'a'],
        ['Which tag creates a hyperlink?', '<link>', '<a>', '<href>', '<url>', 'b'],
        ['Which CSS property changes text color?', 'font-color', 'text-color', 'color', 'foreground', 'c'],
        ['Which tag is used for the largest heading?', '<h6>', '<head>', '<heading>', '<h1>', 'd'],
        ['Which CSS property controls the space outside an element border?', 'padding', 'margin', 'spacing', 'gap', 'b'],
        ['How do you select an element with id "box" in CSS?', '.box', '#box', '*box', '&box', 'b'],
        ['Which display value makes a flex container?', 'display: block', 'display: inline', 'display: flex', 'display: table', 'c'],
        ['Which HTML tag is used to insert an image?', '<image>', '<pic>', '<src>', '<img>', 'd'],
        ['Which property sets the background color?', 'bgcolor', 'background-color', 'color-background', 'back-color', 'b'],
        ['Which tag defines an unordered list?', '<ol>', '<li>', '<ul>', '<list>', 'c'],
      ],
      'Python Basics': [
        ['Which keyword defines a function in Python?', 'func', 'def', 'function', 'lambda', 'b'],
        ['What is the file extension for Python scripts?', '.pt', '.pyt', '.py', '.pyn', 'c'],
        ['Which data type is immutable in Python?', 'list', 'dict', 'set', 'tuple', 'd'],
        ['What does len("QuizBD") return?', '5', '6', '7', 'Error', 'b'],
        ['Which keyword is used to handle exceptions?', 'catch', 'try', 'error', 'handle', 'b'],
        ['How do you start a single-line comment in Python?', '//', '/*', '#', '--', 'c'],
        ['What is the output of 2 ** 3 in Python?', '6', '8', '9', '5', 'b'],
        ['Which method adds a single item to a Python list?', 'push()', 'add()', 'append()', 'insertEnd()', 'c'],
        ['Which operator performs integer (floor) division?', '/', '%', '//', '**', 'c'],
        ['Which keyword is used to import a module?', 'include', 'require', 'using', 'import', 'd'],
      ],
      'SQL & Databases': [
        ['What does SQL stand for?', 'Structured Query Language', 'Simple Question Logic', 'Sequential Query List', 'System Query Language', 'a'],
        ['Which SQL clause filters rows based on a condition?', 'ORDER BY', 'GROUP BY', 'WHERE', 'HAVING', 'c'],
        ['Which command removes all rows from a table along with the table itself?', 'DELETE TABLE', 'DROP TABLE', 'REMOVE TABLE', 'CLEAR TABLE', 'b'],
        ['Which constraint uniquely identifies each row in a table?', 'FOREIGN KEY', 'CHECK', 'PRIMARY KEY', 'DEFAULT', 'c'],
        ['Which SQL statement inserts new data into a table?', 'ADD INTO', 'INSERT INTO', 'PUSH INTO', 'CREATE ROW', 'b'],
        ['Which keyword sorts query results?', 'SORT BY', 'ORDER BY', 'ARRANGE BY', 'ALIGN BY', 'b'],
        ['Which JOIN returns only matching rows from both tables?', 'LEFT JOIN', 'RIGHT JOIN', 'INNER JOIN', 'FULL JOIN', 'c'],
        ['Which aggregate function counts the number of rows?', 'SUM()', 'TOTAL()', 'COUNT()', 'NUMBER()', 'c'],
        ['Which command modifies existing rows in a table?', 'MODIFY', 'CHANGE', 'UPDATE', 'ALTER ROW', 'c'],
        ['What does ACID stand for in database transactions?', 'Atomicity, Consistency, Isolation, Durability', 'Access, Control, Index, Data', 'Automatic, Cached, Indexed, Distributed', 'Active, Consistent, Isolated, Direct', 'a'],
      ],
    },
  },
  Mathematics: {
    description: 'Algebra, geometry, statistics and problem solving',
    topics: {
      Algebra: [
        ['Solve: 2x + 4 = 10. What is x?', '2', '3', '4', '5', 'b'],
        ['What is the value of 3² + 4²?', '12', '25', '49', '7', 'b'],
        ['Simplify: (x + 2)(x - 2)', 'x² - 4', 'x² + 4', 'x² - 2x', 'x² + 2x - 4', 'a'],
        ['If y = 3x and x = 5, what is y?', '8', '10', '15', '35', 'c'],
        ['What is the square root of 144?', '10', '11', '12', '14', 'c'],
        ['Solve: x/4 = 6', 'x = 10', 'x = 24', 'x = 2', 'x = 1.5', 'b'],
        ['What is 5! (5 factorial)?', '25', '60', '120', '720', 'c'],
        ['Which is a prime number?', '21', '27', '29', '33', 'c'],
        ['Expand: (a + b)²', 'a² + b²', 'a² + 2ab + b²', 'a² - 2ab + b²', '2a + 2b', 'b'],
        ['What is the slope of the line y = 4x + 1?', '1', '4', '5', '-4', 'b'],
      ],
      Geometry: [
        ['How many degrees are in a triangle?', '90', '180', '270', '360', 'b'],
        ['What is the area of a rectangle with sides 5 and 8?', '13', '26', '40', '80', 'c'],
        ['What is the formula for the circumference of a circle?', 'πr²', '2πr', 'πd²', '4πr', 'b'],
        ['How many sides does a hexagon have?', '5', '6', '7', '8', 'b'],
        ['What is the area of a triangle with base 10 and height 6?', '16', '30', '60', '36', 'b'],
        ['A right angle measures:', '45°', '60°', '90°', '180°', 'c'],
        ['The longest side of a right triangle is called the:', 'Base', 'Hypotenuse', 'Altitude', 'Median', 'b'],
        ['What is the area of a circle with radius 3 (use π = 3.14)?', '18.84', '28.26', '9.42', '37.68', 'b'],
        ['How many degrees are in a square (sum of angles)?', '180', '270', '360', '540', 'c'],
        ['Two lines that never meet are called:', 'Perpendicular', 'Parallel', 'Intersecting', 'Tangent', 'b'],
      ],
      'Probability & Statistics': [
        ['What is the probability of getting heads on a fair coin toss?', '1/4', '1/3', '1/2', '1', 'c'],
        ['What is the mean of 4, 8, 12?', '6', '8', '10', '24', 'b'],
        ['Which value occurs most frequently in a dataset?', 'Mean', 'Median', 'Mode', 'Range', 'c'],
        ['What is the median of 3, 7, 9, 12, 15?', '7', '9', '10', '12', 'b'],
        ['What is the probability of rolling a 6 on a fair 6-sided die?', '1/2', '1/3', '1/5', '1/6', 'd'],
        ['The difference between the highest and lowest value is called:', 'Variance', 'Range', 'Mean', 'Quartile', 'b'],
        ['The sum of probabilities of all possible outcomes is always:', '0', '0.5', '1', '100', 'c'],
        ['What is the probability of an impossible event?', '0', '0.1', '0.5', '1', 'a'],
        ['How many outcomes exist when tossing two coins together?', '2', '3', '4', '6', 'c'],
        ['Standard deviation is the square root of:', 'Mean', 'Median', 'Mode', 'Variance', 'd'],
      ],
    },
  },
  Science: {
    description: 'Physics, chemistry and biology fundamentals',
    topics: {
      Physics: [
        ['What is the SI unit of force?', 'Joule', 'Newton', 'Watt', 'Pascal', 'b'],
        ['What is the approximate speed of light?', '3 × 10⁸ m/s', '3 × 10⁶ m/s', '3 × 10⁵ km/s²', '300 m/s', 'a'],
        ['Which law states F = ma?', "Newton's first law", "Newton's second law", "Newton's third law", "Ohm's law", 'b'],
        ['What is the unit of electrical resistance?', 'Volt', 'Ampere', 'Ohm', 'Watt', 'c'],
        ['What is the acceleration due to gravity on Earth?', '9.8 m/s²', '8.9 m/s²', '10.8 m/s²', '1 m/s²', 'a'],
        ['Energy of motion is called:', 'Potential energy', 'Kinetic energy', 'Thermal energy', 'Chemical energy', 'b'],
        ['Which of these is a vector quantity?', 'Mass', 'Speed', 'Velocity', 'Time', 'c'],
        ['What is the unit of power?', 'Watt', 'Joule', 'Newton', 'Hertz', 'a'],
        ['Sound cannot travel through:', 'Water', 'Air', 'Steel', 'Vacuum', 'd'],
        ["Ohm's law is:", 'V = IR', 'V = I/R', 'P = IV²', 'F = ma', 'a'],
      ],
      Chemistry: [
        ['What is the chemical symbol for water?', 'HO', 'H₂O', 'O₂', 'HO₂', 'b'],
        ['What is the atomic number of Carbon?', '4', '6', '8', '12', 'b'],
        ['Which gas do plants absorb from the atmosphere?', 'Oxygen', 'Nitrogen', 'Carbon dioxide', 'Hydrogen', 'c'],
        ['What is the pH of pure water?', '0', '5', '7', '14', 'c'],
        ['Which element has the symbol Na?', 'Nitrogen', 'Sodium', 'Neon', 'Nickel', 'b'],
        ['What is the most abundant gas in Earth’s atmosphere?', 'Oxygen', 'Carbon dioxide', 'Argon', 'Nitrogen', 'd'],
        ['Table salt is chemically known as:', 'NaCl', 'KCl', 'CaCO₃', 'NaOH', 'a'],
        ['Which particle has a negative charge?', 'Proton', 'Neutron', 'Electron', 'Nucleus', 'c'],
        ['An acid turns blue litmus paper:', 'Red', 'Green', 'Yellow', 'Colorless', 'a'],
        ['What is the chemical symbol for Gold?', 'Go', 'Gd', 'Ag', 'Au', 'd'],
      ],
      Biology: [
        ['What is known as the powerhouse of the cell?', 'Nucleus', 'Ribosome', 'Mitochondria', 'Golgi body', 'c'],
        ['Which molecule carries genetic information?', 'RNA', 'DNA', 'ATP', 'Glucose', 'b'],
        ['What pigment gives plants their green color?', 'Hemoglobin', 'Melanin', 'Chlorophyll', 'Keratin', 'c'],
        ['How many chambers does a human heart have?', '2', '3', '4', '5', 'c'],
        ['Which blood cells help fight infections?', 'Red blood cells', 'White blood cells', 'Platelets', 'Plasma', 'b'],
        ['Photosynthesis mainly occurs in which part of a plant?', 'Roots', 'Stem', 'Leaves', 'Flowers', 'c'],
        ['Which vitamin is produced when skin is exposed to sunlight?', 'Vitamin A', 'Vitamin C', 'Vitamin D', 'Vitamin K', 'c'],
        ['What is the basic structural unit of all living organisms?', 'Atom', 'Tissue', 'Cell', 'Organ', 'c'],
        ['Which organ filters waste from blood to form urine?', 'Liver', 'Kidney', 'Lung', 'Pancreas', 'b'],
        ['Normal human body temperature is approximately:', '35°C', '37°C', '39°C', '41°C', 'b'],
      ],
    },
  },
  'Computer Fundamentals': {
    description: 'Operating systems, networking and hardware essentials',
    topics: {
      'Operating Systems': [
        ['What does CPU stand for?', 'Central Processing Unit', 'Computer Personal Unit', 'Central Program Utility', 'Core Processing Unit', 'a'],
        ['Which memory is volatile and loses data when power turns off?', 'ROM', 'SSD', 'RAM', 'HDD', 'c'],
        ['What is the core component of an operating system?', 'Shell', 'Kernel', 'Compiler', 'Browser', 'b'],
        ['Which scheduling algorithm executes processes in order of arrival?', 'SJF', 'Round Robin', 'FCFS', 'Priority', 'c'],
        ['What is virtual memory primarily used for?', 'Cooling the CPU', 'Extending usable memory using disk space', 'Speeding up Wi-Fi', 'Formatting hard drives', 'b'],
        ['What condition occurs when processes wait forever for each other?', 'Paging', 'Deadlock', 'Caching', 'Booting', 'b'],
        ['Which command lists files in a Linux terminal?', 'cd', 'pwd', 'ls', 'mkdir', 'c'],
        ['What does GUI stand for?', 'General User Input', 'Graphical User Interface', 'Global Utility Index', 'Guided Unit Interface', 'b'],
        ['Which part loads the operating system at startup?', 'BIOS/UEFI Bootloader', 'GPU Driver', 'Task Manager', 'Firewall', 'a'],
        ['1 Gigabyte (binary) is equal to how many Megabytes?', '512', '1000', '1024', '2048', 'c'],
      ],
      'Computer Networks': [
        ['What does HTTP stand for?', 'HyperText Transfer Protocol', 'High Transmission Text Process', 'Hyperlink Transport Protocol', 'Host Transfer Text Path', 'a'],
        ['Which protocol translates domain names into IP addresses?', 'FTP', 'SMTP', 'DNS', 'SSH', 'c'],
        ['How many layers are in the OSI model?', '4', '5', '7', '8', 'c'],
        ['Which port number does HTTPS use by default?', '21', '80', '443', '3000', 'c'],
        ['What does IP stand for in networking?', 'Internet Protocol', 'Internal Process', 'Interface Port', 'Instant Packet', 'a'],
        ['Which protocol is connection-oriented and reliable?', 'UDP', 'TCP', 'ICMP', 'ARP', 'b'],
        ['Which device connects different networks and routes packets?', 'Hub', 'Repeater', 'Router', 'Modem cable', 'c'],
        ['What command checks reachability of a host on a network?', 'ping', 'mkdir', 'chmod', 'grep', 'a'],
        ['Which address is burned into a network interface card (NIC)?', 'IPv4 Address', 'MAC Address', 'URL', 'Port', 'b'],
        ['What does LAN stand for?', 'Large Access Network', 'Local Area Network', 'Linked Application Node', 'Long Array Network', 'b'],
      ],
    },
  },
  English: {
    description: 'Grammar accuracy, sentence structure and vocabulary',
    topics: {
      'Grammar & Usage': [
        ['Choose the correct sentence:', 'She don’t like coffee.', 'She doesn’t likes coffee.', 'She doesn’t like coffee.', 'She not like coffee.', 'c'],
        ['Fill in the blank: Neither the teacher nor the students ___ present.', 'was', 'were', 'is', 'has', 'b'],
        ['Identify the adjective in: "The quick fox jumped high."', 'fox', 'jumped', 'quick', 'high', 'c'],
        ['Choose the correct preposition: He is good ___ mathematics.', 'in', 'on', 'at', 'for', 'c'],
        ['Which is the past participle of "write"?', 'wrote', 'writing', 'written', 'writes', 'c'],
        ['Fill in the blank: I have lived here ___ 2020.', 'for', 'since', 'from', 'during', 'b'],
        ['Which word is a conjunction?', 'Quickly', 'Although', 'Happy', 'Table', 'b'],
        ['Choose the passive voice of "They built this bridge."', 'This bridge is built by them.', 'This bridge was built by them.', 'This bridge builds them.', 'They were built the bridge.', 'b'],
        ['Choose the correct article: She is ___ honest person.', 'a', 'an', 'the', 'no article', 'b'],
        ['Which sentence uses correct punctuation?', 'Lets eat, grandma!', 'Let’s eat grandma!', 'Let’s eat, grandma!', 'Lets’ eat, grandma!', 'c'],
      ],
      'Vocabulary & Synonyms': [
        ['What is a synonym for "Abundant"?', 'Scarce', 'Plentiful', 'Tiny', 'Empty', 'b'],
        ['What is an antonym for "Optimistic"?', 'Hopeful', 'Cheerful', 'Pessimistic', 'Bright', 'c'],
        ['What does "Benevolent" mean?', 'Cruel', 'Kind and generous', 'Lazy', 'Secretive', 'b'],
        ['What is a synonym for "Diligent"?', 'Careless', 'Hardworking', 'Slow', 'Fragile', 'b'],
        ['What is an antonym for "Transparent"?', 'Clear', 'Visible', 'Opaque', 'Bright', 'c'],
        ['What does "Concise" mean?', 'Very long', 'Brief and clear', 'Confusing', 'Loud', 'b'],
        ['What is a synonym for "Resilient"?', 'Weak', 'Tough and adaptable', 'Temporary', 'Silent', 'b'],
        ['What does "Inevitable" mean?', 'Avoidable', 'Certain to happen', 'Unclear', 'Rare', 'b'],
        ['What is an antonym for "Ancient"?', 'Old', 'Historic', 'Modern', 'Rustic', 'c'],
        ['What is a synonym for "Eloquent"?', 'Articulate', 'Shy', 'Clumsy', 'Rude', 'a'],
      ],
    },
  },
  'General Knowledge': {
    description: 'Bangladesh heritage, history and world geography',
    topics: {
      Bangladesh: [
        ['What is the capital city of Bangladesh?', 'Chattogram', 'Sylhet', 'Dhaka', 'Rajshahi', 'c'],
        ['In which year did Bangladesh gain independence?', '1947', '1952', '1971', '1975', 'c'],
        ['What is the national flower of Bangladesh?', 'Rose', 'Water Lily (Shapla)', 'Lotus', 'Marigold', 'b'],
        ['Which is the longest natural sea beach in the world located in Bangladesh?', 'Kuakata', 'Patenga', 'Cox’s Bazar', 'Saint Martin’s', 'c'],
        ['What is the currency of Bangladesh?', 'Rupee', 'Taka', 'Dinar', 'Ringgit', 'b'],
        ['Who wrote the national anthem of Bangladesh, "Amar Shonar Bangla"?', 'Kazi Nazrul Islam', 'Rabindranath Tagore', 'Jasimuddin', 'Begum Rokeya', 'b'],
        ['Which river is the Padma a major distributary of?', 'Brahmaputra', 'Meghna', 'Ganges', 'Karnaphuli', 'c'],
        ['What is the largest mangrove forest in the world, located partly in Bangladesh?', 'Lawachara', 'Sundarbans', 'Ratargul', 'Modhupur', 'b'],
        ['International Mother Language Day is observed on which date?', '16 December', '26 March', '21 February', '14 April', 'c'],
        ['Which bridge connects Munshiganj and Shariatpur across the Padma River?', 'Jamuna Bridge', 'Padma Bridge', 'Meghna Bridge', 'Hardinge Bridge', 'b'],
      ],
      'World & Geography': [
        ['Which is the largest ocean on Earth?', 'Atlantic Ocean', 'Indian Ocean', 'Arctic Ocean', 'Pacific Ocean', 'd'],
        ['Which continent has the highest population?', 'Africa', 'Europe', 'Asia', 'South America', 'c'],
        ['Which planet is closest to the Sun?', 'Venus', 'Mercury', 'Mars', 'Earth', 'b'],
        ['What is the longest river in South America?', 'Nile', 'Amazon', 'Danube', 'Mississippi', 'b'],
        ['Mount Everest lies in which mountain range?', 'Andes', 'Alps', 'Rockies', 'Himalayas', 'd'],
        ['Which country is known as the Land of the Rising Sun?', 'South Korea', 'Japan', 'Thailand', 'China', 'b'],
        ['Which is the largest desert in the world (hot desert)?', 'Gobi', 'Kalahari', 'Sahara', 'Thar', 'c'],
        ['How many continents are there on Earth?', '5', '6', '7', '8', 'c'],
        ['Which country has the capital city Ottawa?', 'Australia', 'Canada', 'New Zealand', 'Switzerland', 'b'],
        ['Which gas makes up most of the Sun?', 'Oxygen', 'Nitrogen', 'Hydrogen', 'Carbon dioxide', 'c'],
      ],
    },
  },
};

// 1. create db + tables
const conn = await mysql.createConnection({ ...dbConfig, multipleStatements: true });
const schema = fs.readFileSync(path.join(__dirname, '..', 'schema.sql'), 'utf8').replaceAll('quizbd', DB);
await conn.query(schema);
await conn.query(`USE \`${DB}\``);

// 2. admin account
const adminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
const adminPass = process.env.ADMIN_PASSWORD || '';
const WEAK_ADMIN_PASSWORDS = new Set(['admin123', 'password', '12345678', 'changeme']);

if (!adminEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmail)) {
  throw new Error('ADMIN_EMAIL must be set to a valid email address in .env before seeding');
}
if (adminPass.length < 12 || WEAK_ADMIN_PASSWORDS.has(adminPass.toLowerCase())) {
  throw new Error('ADMIN_PASSWORD must be set to a strong password (at least 12 characters) in .env before seeding');
}

const [admins] = await conn.execute('SELECT id FROM users WHERE email = ?', [adminEmail]);
if (!admins.length) {
  const hash = await bcrypt.hash(adminPass, 10);
  await conn.execute("INSERT INTO users (name, email, password, role) VALUES ('Admin', ?, ?, 'admin')", [adminEmail, hash]);
  console.log(`Admin created: ${adminEmail}`);
}

// 3. seed subjects, topics and questions idempotently (adds any missing subjects/topics)
let addedSubjects = 0;
let addedTopics = 0;
let addedQuestions = 0;

for (const [subject, { description, topics }] of Object.entries(data)) {
  const [existingSub] = await conn.query('SELECT id FROM subjects WHERE name = ?', [subject]);
  let subjectId;
  if (existingSub.length) {
    subjectId = existingSub[0].id;
    await conn.query('UPDATE subjects SET description = ? WHERE id = ?', [description, subjectId]);
  } else {
    const [s] = await conn.query('INSERT INTO subjects (name, description) VALUES (?, ?)', [subject, description]);
    subjectId = s.insertId;
    addedSubjects++;
  }

  for (const [topic, questions] of Object.entries(topics)) {
    const [existingTopic] = await conn.query('SELECT id FROM topics WHERE subject_id = ? AND name = ?', [subjectId, topic]);
    let topicId;
    if (existingTopic.length) {
      topicId = existingTopic[0].id;
    } else {
      const [t] = await conn.query('INSERT INTO topics (subject_id, name) VALUES (?, ?)', [subjectId, topic]);
      topicId = t.insertId;
      addedTopics++;
    }

    const [[{ qCount }]] = await conn.query('SELECT COUNT(*) AS qCount FROM questions WHERE topic_id = ?', [topicId]);
    if (qCount === 0) {
      for (const q of questions) {
        await conn.query(
          'INSERT INTO questions (topic_id, question, option_a, option_b, option_c, option_d, correct) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [topicId, ...q]
        );
        addedQuestions++;
      }
    }
  }
}

console.log(`Seed complete: +${addedSubjects} subjects, +${addedTopics} topics, +${addedQuestions} questions.`);
await conn.end();
