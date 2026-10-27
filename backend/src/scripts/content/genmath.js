// General Mathematics (GENMATH): eight modules, two per grading period.
// Format: see index.js.

export default {
    code: "GENMATH",
    modules: [
        {
            title: "Functions and Their Graphs",
            description: "Representing and evaluating real-life functions",
            term: "1st Quarter",
            assignment: "Functions Problem Set",
            // Handout: existing entry in ../handoutContent.js.
            activity: [
                ["p", "This activity is your Functions Problem Set. Answer all parts on paper or in a document, show your complete solutions, and submit a clear photo or file in the Assignments tab."],
                ["h", "Part A. Function or not?"],
                ["p", "Tell whether each relation is a function. Give a one-sentence reason for each."],
                ["bullet", "(a) {(1, 4), (2, 5), (3, 4), (4, 7)}   (b) {(2, 1), (2, 3), (5, 6)}   (c) y = x^2 + 1   (d) x = y^2"],
                ["h", "Part B. Evaluating functions"],
                ["p", "Let f(x) = x^2 - 4x + 3. Make a table of values for x = -2, 0, 1, 3, and 5, showing the substitution for each."],
                ["h", "Part C. Piecewise function"],
                ["p", "A courier charges PHP 60 for a parcel of up to 3 kg and PHP 15 for each additional kilogram (whole kilograms only; hypothetical rates). Write the piecewise function C(w) for a parcel of w kg, then find the cost of a 2 kg, a 5 kg, and an 8 kg parcel."],
                ["h", "Part D. Operations on functions"],
                ["p", "Let f(x) = 2x - 1 and g(x) = x^2 + 3. Find (f + g)(x), (f - g)(x), (f g)(x), (f o g)(x), and (g o f)(x). Then use your answers to explain whether f o g and g o f are equal."],
                ["h", "How your work is checked"],
                ["table", {
                    widths: [0.6, 0.4],
                    labels: true,
                    rows: [
                        ["Criterion", "Points"],
                        ["Part A: correct answers with reasons", "8"],
                        ["Part B: correct values with substitution shown", "10"],
                        ["Part C: correct function and costs", "10"],
                        ["Part D: correct results and simplified forms", "17"],
                        ["Neat, complete, and organized solutions", "5"]
                    ]
                }]
            ],
            quiz: [
                {
                    question: "Which relation is a function?",
                    choices: ["{(2, 1), (2, 4), (3, 5)}", "{(0, 0), (1, 1), (1, -1)}", "x = y^2", "{(1, 3), (2, 3), (3, 5)}"],
                    answer: 3,
                    explanation: "Each x in {(1, 3), (2, 3), (3, 5)} has exactly one output. Different inputs may share an output; the others pair one x with two y values."
                },
                {
                    question: "If f(x) = 2x^2 - 3x + 1, what is f(-2)?",
                    choices: ["3", "15", "23", "-1"],
                    answer: 1,
                    explanation: "f(-2) = 2(4) - 3(-2) + 1 = 8 + 6 + 1 = 15. Square -2 before multiplying by 2, and note that -3(-2) = +6."
                },
                {
                    question: "Let f(x) = x + 2 and g(x) = x^2 - 1. What is (f o g)(3)?",
                    choices: ["10", "24", "40", "8"],
                    answer: 0,
                    explanation: "Work from the inside out: g(3) = 9 - 1 = 8, then f(8) = 8 + 2 = 10. The value 24 is (g o f)(3)."
                },
                {
                    question: "A ride costs PHP 15 for the first 4 km and PHP 2 for each additional kilometer. How much is a 9 km trip?",
                    choices: ["PHP 18", "PHP 33", "PHP 25", "PHP 23"],
                    answer: 2,
                    explanation: "Use the second piece: f(9) = 15 + 2(9 - 4) = 15 + 10 = PHP 25. Only the kilometers beyond the first 4 are charged PHP 2 each."
                },
                {
                    question: "According to the vertical line test, a graph is NOT the graph of a function when:",
                    choices: ["it crosses the y-axis", "some horizontal line crosses it more than once", "it is not a straight line", "some vertical line crosses it more than once"],
                    answer: 3,
                    explanation: "A vertical line crossing twice means one x-value has two y-values, which a function does not allow."
                }
            ]
        },
        {
            title: "Rational Functions",
            description: "Equations, inequalities, domains, and ranges",
            term: "1st Quarter",
            assignment: "Graphing Worksheet",
            // Handout: existing entry in ../handoutContent.js.
            activity: [
                ["p", "This activity is your Graphing Worksheet. Complete it on graphing paper (or a printed grid) and submit a clear photo or scan in the Assignments tab."],
                ["h", "Function 1: f(x) = (x - 3) / (x + 2)"],
                ["bullet", "Step 1. State the domain."],
                ["bullet", "Step 2. Find the x-intercept and the y-intercept."],
                ["bullet", "Step 3. Find the vertical asymptote and the horizontal asymptote."],
                ["bullet", "Step 4. Make a table of values for x = -7, -4, -3, -1, 0, 1, 3, and 8."],
                ["bullet", "Step 5. Draw the asymptotes as dashed lines, plot the points, and sketch both branches of the graph."],
                ["h", "Function 2: g(x) = (2x + 4) / (x - 1)"],
                ["p", "Repeat Steps 1 to 5 for g(x). Choose at least six x-values of your own, with some on each side of the vertical asymptote."],
                ["h", "How your work is checked"],
                ["table", {
                    widths: [0.6, 0.4],
                    labels: true,
                    rows: [
                        ["Criterion", "Points"],
                        ["Correct domain and intercepts", "10"],
                        ["Correct asymptotes, drawn as dashed lines", "10"],
                        ["Accurate tables of values", "10"],
                        ["Graphs that match the tables and approach the asymptotes", "15"],
                        ["Labels, scale, and neatness", "5"]
                    ]
                }]
            ],
            quiz: [
                {
                    question: "What is the domain of f(x) = (x + 5) / (x^2 - 4)?",
                    choices: ["All real numbers except x = -5", "All real numbers except x = 2", "All real numbers except x = 2 and x = -2", "All real numbers"],
                    answer: 2,
                    explanation: "The denominator x^2 - 4 = (x - 2)(x + 2) is zero at x = 2 and x = -2, so both values are excluded. The zero of the numerator is allowed."
                },
                {
                    question: "What is the vertical asymptote of f(x) = (2x + 1) / (x - 3)?",
                    choices: ["x = -3", "x = 3", "x = -1/2", "y = 2"],
                    answer: 1,
                    explanation: "x = 3 makes the denominator zero but not the numerator. x = -1/2 is the x-intercept and y = 2 is the horizontal asymptote."
                },
                {
                    question: "What is the horizontal asymptote of f(x) = (3x - 1) / (x + 4)?",
                    choices: ["y = 0", "y = -1/4", "x = -4", "y = 3"],
                    answer: 3,
                    explanation: "The numerator and denominator have the same degree, so the horizontal asymptote is the ratio of the leading coefficients: y = 3/1 = 3."
                },
                {
                    question: "Solve 1/x + 1/(2x) = 3/4.",
                    choices: ["x = 2", "x = 4/3", "x = 1/2", "x = 3"],
                    answer: 0,
                    explanation: "Multiply both sides by the LCD 4x: 4 + 2 = 3x, so x = 2. Check: 1/2 + 1/4 = 3/4, and x = 2 makes no denominator zero."
                },
                {
                    question: "What is the solution of x / (x - 1) = 1 / (x - 1)?",
                    choices: ["x = 1", "x = 0", "No solution, because x = 1 is extraneous", "x = -1"],
                    answer: 2,
                    explanation: "Multiplying by (x - 1) gives x = 1, but x = 1 makes the denominators zero. It must be rejected, so the equation has no solution."
                }
            ]
        },
        {
            title: "Inverse Functions",
            description: "One-to-one functions and their inverses",
            term: "2nd Quarter",
            assignment: "Inverse Functions Activity",
            handout: {
                objectives: [
                    "tell whether a function is one-to-one;",
                    "find the inverse of a one-to-one function;",
                    "describe the domain, range, and graph of an inverse function;",
                    "solve real-life problems involving inverse functions."
                ],
                content: [
                    ["h", "1. One-to-one functions"],
                    ["p", "A function is one-to-one if different inputs always give different outputs: if f(a) = f(b), then a = b. On a graph, use the horizontal line test: if some horizontal line crosses the graph more than once, the function is not one-to-one."],
                    ["term", "One-to-one", "f(x) = 2x + 1: every output comes from exactly one input."],
                    ["term", "Not one-to-one", "f(x) = x^2: f(-3) = f(3) = 9, so the output 9 comes from two inputs."],
                    ["p", "Real-life example: each Learner Reference Number (LRN) belongs to exactly one student, so \"student -> LRN\" is one-to-one. Many students share a birthday, so \"student -> birthday\" is not."],
                    ["h", "2. The inverse of a function"],
                    ["p", "If f is one-to-one, its inverse f^-1 undoes what f does: if f(a) = b, then f^-1(b) = a. The domain of f^-1 is the range of f, and the range of f^-1 is the domain of f."],
                    ["h", "3. Finding the inverse: f(x) = 3x - 2"],
                    ["term", "Step 1", "Replace f(x) with y: y = 3x - 2."],
                    ["term", "Step 2", "Interchange x and y: x = 3y - 2."],
                    ["term", "Step 3", "Solve for y: 3y = x + 2, so y = (x + 2) / 3. Thus f^-1(x) = (x + 2) / 3."],
                    ["term", "Step 4", "Check: f(f^-1(x)) = 3[(x + 2) / 3] - 2 = x + 2 - 2 = x."],
                    ["h", "4. A rational example: f(x) = (2x + 1) / (x - 3)"],
                    ["p", "Interchange x and y: x = (2y + 1) / (y - 3). Then x(y - 3) = 2y + 1, so xy - 3x = 2y + 1 and xy - 2y = 3x + 1. Factor: y(x - 2) = 3x + 1, so f^-1(x) = (3x + 1) / (x - 2)."],
                    ["p", "The domain of f is all reals except 3; its range is all reals except 2, which is the domain of f^-1. Check: f(5) = 11/2, and f^-1(11/2) = (33/2 + 1) / (11/2 - 2) = (35/2) / (7/2) = 5."],
                    ["h", "5. Graphs of inverse functions"],
                    ["p", "The graph of f^-1 is the reflection of the graph of f across the line y = x: every point (a, b) on f becomes (b, a) on f^-1. For f(x) = 2x + 1:"],
                    ["table", {
                        widths: [0.2, 0.4, 0.4],
                        labels: true,
                        rows: [
                            ["x", "Point on f", "Point on f^-1"],
                            ["-1", "(-1, -1)", "(-1, -1)"],
                            ["0", "(0, 1)", "(1, 0)"],
                            ["1", "(1, 3)", "(3, 1)"],
                            ["2", "(2, 5)", "(5, 2)"]
                        ]
                    }],
                    ["h", "6. Real-life example"],
                    ["p", "To convert Fahrenheit to Celsius, C = (5/9)(F - 32). Its inverse converts Celsius back to Fahrenheit: F = (9/5)C + 32. A body temperature of 37 degrees C is (9/5)(37) + 32 = 98.6 degrees F."],
                    ["note", "f^-1(x) does not mean 1 / f(x). Only one-to-one functions have inverses; for a function like f(x) = x^2, restrict the domain (x >= 0) first, and then f^-1(x) = sqrt(x)."]
                ],
                questions: [
                    "Is f(x) = x^2 + 1 one-to-one? Explain.",
                    "Find the inverse of g(x) = (x - 5) / 2.",
                    "If f is one-to-one and f(4) = 11, what is f^-1(11)?",
                    "Find the inverse of h(x) = x^3 + 1."
                ],
                answers: [
                    "No. f(-1) = f(1) = 2, so two inputs share an output; the graph fails the horizontal line test.",
                    "Interchange x and y: x = (y - 5) / 2, so y = 2x + 5. Thus g^-1(x) = 2x + 5.",
                    "f^-1(11) = 4, because the inverse sends each output back to its input.",
                    "x = y^3 + 1 gives y^3 = x - 1, so h^-1(x) = (x - 1)^(1/3), the cube root of x - 1."
                ]
            },
            activity: [
                ["p", "This Learning Activity is your class assignment, \"Inverse Functions Activity\". Work on paper and show your complete solutions. Submit your work in the Assignments tab before the deadline your teacher sets."],
                ["h", "Tasks"],
                ["bullet", "1. Tell whether each is one-to-one: (a) {(1, 4), (2, 5), (3, 4)}  (b) f(x) = 5x - 7  (c) g(x) = |x|  (d) h(x) = x^3."],
                ["bullet", "2. Find the inverse of f(x) = 4x + 3 and of g(x) = (x + 1) / (x - 2)."],
                ["bullet", "3. Verify your first answer in Task 2 by showing that f(f^-1(x)) = x."],
                ["bullet", "4. On one set of axes, graph f(x) = 2x - 4, its inverse, and the line y = x. Describe how the two graphs are related."],
                ["bullet", "5. A print shop charges C(n) = 50 + 2n pesos for n pages (hypothetical rates). Find the inverse function and use it to find how many pages PHP 130 will pay for."],
                ["h", "How your work is checked (20 points)"],
                ["table", {
                    widths: [0.75, 0.25],
                    labels: false,
                    rows: [
                        ["Criterion", "Points"],
                        ["Correct answers", "10"],
                        ["Complete solution shown for each task", "6"],
                        ["Neat and organized work", "4"]
                    ]
                }]
            ],
            activityKey: [
                ["h", "Answers"],
                ["term", "1", "(a) No, 4 comes from 1 and 3. (b) Yes. (c) No, g(-2) = g(2). (d) Yes."],
                ["term", "2", "f^-1(x) = (x - 3) / 4; g^-1(x) = (2x + 1) / (x - 1)."],
                ["term", "3", "f((x - 3) / 4) = 4[(x - 3) / 4] + 3 = x - 3 + 3 = x."],
                ["term", "4", "f^-1(x) = (x + 4) / 2. The graphs are reflections of each other across y = x."],
                ["term", "5", "n = (C - 50) / 2. For C = 130, n = 80 / 2 = 40 pages."]
            ],
            quiz: [
                {
                    question: "Which function is one-to-one?",
                    choices: ["f(x) = x^2", "f(x) = |x|", "f(x) = 2x - 7", "f(x) = x^2 - 4x"],
                    answer: 2,
                    explanation: "A non-horizontal linear function passes the horizontal line test. The others repeat outputs, e.g. (-1)^2 = 1^2 and |-3| = |3|."
                },
                {
                    question: "What is the inverse of f(x) = (x + 4) / 3?",
                    choices: ["f^-1(x) = 3x - 4", "f^-1(x) = 3x + 4", "f^-1(x) = (x - 4) / 3", "f^-1(x) = 3 / (x + 4)"],
                    answer: 0,
                    explanation: "Interchange x and y: x = (y + 4) / 3, so 3x = y + 4 and y = 3x - 4. The inverse undoes the steps in reverse order."
                },
                {
                    question: "If f(x) = (2x + 1) / (x - 3), what is the domain of f^-1?",
                    choices: ["All real numbers except 3", "All real numbers except 2", "All real numbers except -1/2", "All real numbers"],
                    answer: 1,
                    explanation: "The domain of f^-1 is the range of f. Here f^-1(x) = (3x + 1) / (x - 2), so x = 2 is excluded."
                },
                {
                    question: "How is the graph of f^-1 related to the graph of f?",
                    choices: ["It is the reflection across the x-axis", "It is the reflection across the y-axis", "It is the same graph shifted up 1 unit", "It is the reflection across the line y = x"],
                    answer: 3,
                    explanation: "Each point (a, b) on f becomes (b, a) on f^-1, which is a reflection across y = x."
                },
                {
                    question: "If f(x) = x^3 - 2, what is f^-1(25)?",
                    choices: ["23", "27", "3", "1/25"],
                    answer: 2,
                    explanation: "f^-1(25) is the input that gives 25: x^3 - 2 = 25, so x^3 = 27 and x = 3. Note that f^-1(25) is not 1 / f(25)."
                }
            ]
        },
        {
            title: "Exponential and Logarithmic Functions",
            description: "Growth, decay, and the laws of logarithms",
            term: "2nd Quarter",
            assignment: "Exponential and Logarithmic Functions Activity",
            handout: {
                objectives: [
                    "describe exponential functions and use them to model growth and decay;",
                    "solve exponential equations by writing both sides with the same base;",
                    "convert between exponential and logarithmic forms and apply the laws of logarithms;",
                    "solve logarithmic equations and reject extraneous solutions."
                ],
                content: [
                    ["h", "1. Exponential functions"],
                    ["p", "An exponential function has the form f(x) = b^x, where b > 0 and b is not equal to 1. Its domain is all real numbers, its range is y > 0, its y-intercept is (0, 1), and its horizontal asymptote is y = 0."],
                    ["term", "Growth", "b > 1: the graph rises from left to right, e.g. f(x) = 2^x."],
                    ["term", "Decay", "0 < b < 1: the graph falls from left to right, e.g. f(x) = (1/2)^x."],
                    ["table", {
                        labels: true,
                        rows: [
                            ["x", "-2", "-1", "0", "1", "2", "3"],
                            ["2^x", "1/4", "1/2", "1", "2", "4", "8"]
                        ]
                    }],
                    ["h", "2. Growth and decay models"],
                    ["term", "Growth", "A culture starts with 500 bacteria and doubles every 3 hours: N(t) = 500(2)^(t/3). After 12 hours, N(12) = 500(2)^4 = 8,000 bacteria."],
                    ["term", "Decay", "A substance has a half-life of 10 years. Starting with 80 g: A(t) = 80(1/2)^(t/10). After 30 years, A(30) = 80(1/2)^3 = 10 g."],
                    ["h", "3. Solving exponential equations"],
                    ["p", "Write both sides as powers of the same base, then set the exponents equal."],
                    ["term", "Example 1", "2^(x + 1) = 8 = 2^3, so x + 1 = 3 and x = 2."],
                    ["term", "Example 2", "9^x = 27 becomes 3^(2x) = 3^3, so 2x = 3 and x = 3/2."],
                    ["h", "4. Logarithms"],
                    ["p", "log_b x = y means b^y = x (b > 0, b not 1, x > 0). A logarithm is an exponent. log x with no base means base 10 (common logarithm); ln x means base e (natural logarithm)."],
                    ["table", {
                        widths: [0.34, 0.33, 0.33],
                        labels: true,
                        rows: [
                            ["Logarithmic form", "Exponential form", "Value"],
                            ["log_2 8", "2^3 = 8", "3"],
                            ["log 1000", "10^3 = 1000", "3"],
                            ["log_5 1", "5^0 = 1", "0"],
                            ["log_3 (1/9)", "3^(-2) = 1/9", "-2"]
                        ]
                    }],
                    ["h", "5. Laws of logarithms"],
                    ["bullet", "Product: log_b (MN) = log_b M + log_b N"],
                    ["bullet", "Quotient: log_b (M/N) = log_b M - log_b N"],
                    ["bullet", "Power: log_b (M^p) = p log_b M"],
                    ["bullet", "Change of base: log_b x = log x / log b; e.g. log_2 10 = 1 / log 2, about 3.3219"],
                    ["h", "6. Solving a logarithmic equation: log_2 x + log_2 (x - 2) = 3"],
                    ["p", "Product law: log_2 [x(x - 2)] = 3, so x(x - 2) = 2^3 = 8. Then x^2 - 2x - 8 = 0 and (x - 4)(x + 2) = 0, so x = 4 or x = -2. Reject x = -2, since log_2 (-2) is undefined. Check: log_2 4 + log_2 2 = 2 + 1 = 3. The solution is x = 4."],
                    ["note", "Logarithms are defined only for positive numbers. Always check each answer in the original equation, and reject any value that makes the argument of a logarithm zero or negative."]
                ],
                questions: [
                    "Solve 3^(2x - 1) = 27.",
                    "Write log_4 64 = 3 in exponential form.",
                    "Expand log (x^2 y / z) using the laws of logarithms.",
                    "A culture of 500 bacteria doubles every 3 hours. How long until it reaches 4,000 bacteria?"
                ],
                answers: [
                    "27 = 3^3, so 2x - 1 = 3 and x = 2.",
                    "4^3 = 64.",
                    "2 log x + log y - log z.",
                    "500(2)^(t/3) = 4000 gives 2^(t/3) = 8 = 2^3, so t/3 = 3 and t = 9 hours."
                ]
            },
            activity: [
                ["p", "This Learning Activity is your class assignment, \"Exponential and Logarithmic Functions Activity\". Work on paper and show your complete solutions. Submit your work in the Assignments tab before the deadline your teacher sets."],
                ["h", "Tasks"],
                ["bullet", "1. Make tables of values for y = 2^x and y = (1/2)^x for x = -2 to 2, and graph both on one set of axes. Which shows growth and which shows decay?"],
                ["bullet", "2. Solve: (a) 5^(x - 1) = 125  (b) 4^x = 32."],
                ["bullet", "3. Evaluate: (a) log_3 81  (b) log 0.01  (c) log_2 (1/8)."],
                ["bullet", "4. Solve: (a) log_3 (x + 1) = 2  (b) log x + log (x - 3) = 1."],
                ["bullet", "5. A 200 mg dose of a medicine has a half-life of 4 hours. How much remains after 12 hours?"],
                ["h", "How your work is checked (20 points)"],
                ["table", {
                    widths: [0.75, 0.25],
                    labels: false,
                    rows: [
                        ["Criterion", "Points"],
                        ["Correct answers", "10"],
                        ["Complete solution shown for each task", "6"],
                        ["Neat and organized work", "4"]
                    ]
                }]
            ],
            activityKey: [
                ["h", "Answers"],
                ["term", "1", "y = 2^x rises (growth); y = (1/2)^x falls (decay). Both pass through (0, 1)."],
                ["term", "2", "(a) 5^(x - 1) = 5^3, so x = 4. (b) 2^(2x) = 2^5, so x = 5/2."],
                ["term", "3", "(a) 4  (b) -2  (c) -3"],
                ["term", "4", "(a) x + 1 = 3^2 = 9, so x = 8. (b) x(x - 3) = 10 gives x = 5 or x = -2; reject -2, so x = 5."],
                ["term", "5", "200(1/2)^(12/4) = 200(1/8) = 25 mg."]
            ],
            quiz: [
                {
                    question: "Which function shows exponential decay?",
                    choices: ["f(x) = 0.8(3)^x", "f(x) = 3(0.8)^x", "f(x) = 3x^0.8", "f(x) = 0.8x + 3"],
                    answer: 1,
                    explanation: "Decay happens when the base is between 0 and 1. In f(x) = 3(0.8)^x the base is 0.8; in 0.8(3)^x the base is 3, which is growth."
                },
                {
                    question: "What is the value of log_2 32?",
                    choices: ["16", "64", "2.5", "5"],
                    answer: 3,
                    explanation: "log_2 32 asks for the exponent on 2 that gives 32. Since 2^5 = 32, the value is 5."
                },
                {
                    question: "Solve 2^(x + 3) = 16.",
                    choices: ["x = 1", "x = 5", "x = 13", "x = 2"],
                    answer: 0,
                    explanation: "16 = 2^4, so x + 3 = 4 and x = 1. Setting x + 3 = 16 forgets to write 16 as a power of 2."
                },
                {
                    question: "What is log 50 + log 2?",
                    choices: ["log 52", "2", "log 25", "100"],
                    answer: 1,
                    explanation: "By the product law, log 50 + log 2 = log (50 x 2) = log 100 = 2. The logs of a sum are not added."
                },
                {
                    question: "Solve log_3 x + log_3 (x - 8) = 2.",
                    choices: ["x = -1 only", "x = 9 or x = -1", "x = 9 only", "No solution"],
                    answer: 2,
                    explanation: "x(x - 8) = 3^2 = 9 gives x^2 - 8x - 9 = 0, so x = 9 or x = -1. Reject -1 because log_3 (-1) is undefined."
                }
            ]
        },
        {
            title: "Financial Mathematics",
            description: "Interest, annuities, and practical applications",
            term: "3rd Quarter",
            assignment: "Business Math Performance Task",
            // Handout: existing entry in ../handoutContent.js.
            activity: [
                ["p", "This activity is your Business Math Performance Task. Prepare your solutions and recommendation in a document or on paper, then submit it in the Assignments tab."],
                ["h", "Scenario"],
                ["p", "Aling Rosa runs a small sari-sari store and has PHP 50,000 in savings. She wants to grow it for 5 years before expanding her store. Use the hypothetical rates below; they are examples, not actual bank rates."],
                ["bullet", "Option A: a deposit earning 4% simple interest per year."],
                ["bullet", "Option B: a deposit earning 4% compounded annually, quarterly, or monthly."],
                ["bullet", "Option C: instead of one deposit, she saves PHP 2,000 at the end of every month for 3 years at 6% compounded monthly."],
                ["h", "What to do"],
                ["bullet", "1. Compute the future value of Option A after 5 years."],
                ["bullet", "2. Compute the future value of Option B after 5 years for each compounding frequency."],
                ["bullet", "3. Compute the future value of the annuity in Option C, the total of her deposits, and the interest earned."],
                ["bullet", "4. Summarize Options A and B in a comparison table, then write a 5 to 8 sentence recommendation for Aling Rosa that explains which option grows her money most and why."],
                ["h", "How your work is checked"],
                ["table", {
                    widths: [0.6, 0.4],
                    labels: true,
                    rows: [
                        ["Criterion", "Points"],
                        ["Correct formulas and values of j and n", "15"],
                        ["Accurate computations (to the centavo)", "15"],
                        ["Clear comparison table", "10"],
                        ["Recommendation supported by the results", "10"]
                    ]
                }]
            ],
            quiz: [
                {
                    question: "What is the simple interest on PHP 8,000 at 6% per year for 2 years?",
                    choices: ["PHP 960", "PHP 480", "PHP 8,960", "PHP 9,600"],
                    answer: 0,
                    explanation: "I = Prt = 8,000(0.06)(2) = PHP 960. PHP 8,960 is the future value, not the interest."
                },
                {
                    question: "Find the future value of PHP 10,000 at 8% compounded quarterly for 2 years.",
                    choices: ["PHP 11,600.00", "PHP 11,664.00", "PHP 11,716.59", "PHP 11,728.88"],
                    answer: 2,
                    explanation: "j = 0.08/4 = 0.02 and n = 4 x 2 = 8, so F = 10,000(1.02)^8 = PHP 11,716.59. PHP 11,664.00 is annual compounding and PHP 11,728.88 is monthly."
                },
                {
                    question: "For 5 years of monthly payments at 12% compounded monthly, what are j and n?",
                    choices: ["j = 0.12, n = 5", "j = 0.01, n = 60", "j = 0.12, n = 60", "j = 0.01, n = 5"],
                    answer: 1,
                    explanation: "The rate per period is j = 0.12/12 = 0.01, and the number of periods is n = 12 x 5 = 60 months."
                },
                {
                    question: "PHP 10,000 is invested at 6% for 5 years. Which option gives the largest future value?",
                    choices: ["6% simple interest", "6% compounded annually", "6% compounded quarterly", "6% compounded monthly"],
                    answer: 3,
                    explanation: "At the same annual rate, more frequent compounding adds interest more often, so each period earns on a larger balance."
                },
                {
                    question: "You deposit PHP 500 at the end of each month for 12 months at 12% compounded monthly. What is the future value?",
                    choices: ["PHP 6,000.00", "PHP 6,341.25", "PHP 6,720.00", "PHP 6,760.95"],
                    answer: 1,
                    explanation: "j = 0.01 and n = 12: F = 500[(1.01^12 - 1) / 0.01] = PHP 6,341.25. Each deposit earns interest only from the month it is made."
                }
            ]
        },
        {
            title: "Stocks, Bonds, and Loans",
            description: "Basic investments and business and consumer loans",
            term: "3rd Quarter",
            assignment: "Stocks, Bonds, and Loans Activity",
            handout: {
                objectives: [
                    "describe stocks and bonds and tell how they differ;",
                    "compute dividends, dividend yield, and bond coupon payments;",
                    "distinguish business loans from consumer loans;",
                    "compute the regular payment of an amortized loan."
                ],
                content: [
                    ["h", "1. Stocks"],
                    ["p", "A stock is a share in the ownership of a company. Stockholders may earn dividends and may gain (or lose) when the share price changes. In the Philippines, shares of listed companies are traded on the Philippine Stock Exchange (PSE)."],
                    ["term", "Dividend", "the part of a company's profit paid to its stockholders, usually stated per share."],
                    ["term", "Market value", "the price of one share when it is bought or sold."],
                    ["term", "Dividend yield", "annual dividend per share / market price per share, written as a percent."],
                    ["term", "Example", "A company declares PHP 5,000,000 in dividends on 2,000,000 shares: PHP 2.50 per share. If one share sells for PHP 50, the yield is 2.50 / 50 = 5%. An owner of 300 shares receives 300 x 2.50 = PHP 750."],
                    ["h", "2. Bonds"],
                    ["p", "A bond is a loan from the investor to a company or the government. The issuer pays interest (coupons) at regular intervals and repays the face value on the maturity date."],
                    ["term", "Face value", "the amount repaid at maturity."],
                    ["term", "Coupon rate", "the annual interest rate on the face value."],
                    ["term", "Example", "A PHP 100,000 bond with a 6% coupon rate paid semi-annually pays 100,000(0.06) / 2 = PHP 3,000 every 6 months. Over 10 years that is 20 coupons, or PHP 60,000, plus the PHP 100,000 face value at maturity."],
                    ["table", {
                        widths: [0.24, 0.38, 0.38],
                        labels: true,
                        rows: [
                            ["Feature", "Stocks", "Bonds"],
                            ["You own", "part of the company", "a loan to the issuer"],
                            ["Income", "dividends (not guaranteed)", "fixed coupon payments"],
                            ["Risk", "generally higher", "generally lower"],
                            ["Maturity", "none", "face value repaid at maturity"]
                        ]
                    }],
                    ["h", "3. Business and consumer loans"],
                    ["term", "Business loan", "money borrowed for a business, such as capital, equipment, or inventory."],
                    ["term", "Consumer loan", "money borrowed for personal or household use, such as an appliance, a car, a house, or tuition."],
                    ["term", "Collateral", "an asset pledged to the lender as security; a mortgage is a loan secured by real property."],
                    ["h", "4. Amortized loans"],
                    ["p", "To amortize a loan is to pay it off, with interest, in equal payments at equal intervals. The regular payment is R = Pj / [1 - (1 + j)^(-n)], where P is the amount borrowed, j the rate per period, and n the number of payments."],
                    ["term", "Example", "A store owner borrows PHP 100,000 at 12% compounded monthly, payable monthly for 12 months: j = 0.01, n = 12. R = 100,000(0.01) / (1 - 1.01^(-12)) = PHP 8,884.88. Total paid: 12 x 8,884.88 = PHP 106,618.56, so the interest is PHP 6,618.56."],
                    ["note", "Compare loans by their total cost, not just the monthly payment. A longer term lowers each payment but increases the total interest paid."]
                ],
                questions: [
                    "A stock pays an annual dividend of PHP 1.80 per share and sells for PHP 36. What is its dividend yield?",
                    "A PHP 50,000 bond has an 8% coupon rate paid semi-annually. How much is each coupon payment?",
                    "Classify each loan: (a) a loan to buy a delivery truck for a bakery; (b) a loan to buy a family refrigerator.",
                    "Find the monthly payment on a PHP 20,000 loan at 18% compounded monthly, payable in 12 months."
                ],
                answers: [
                    "1.80 / 36 = 0.05, or 5%.",
                    "50,000(0.08) / 2 = PHP 2,000 every 6 months.",
                    "(a) Business loan; (b) consumer loan.",
                    "j = 0.015, n = 12: R = 20,000(0.015) / (1 - 1.015^(-12)) = PHP 1,833.60, for a total of PHP 22,003.20."
                ]
            },
            activity: [
                ["p", "This Learning Activity is your class assignment, \"Stocks, Bonds, and Loans Activity\". Work on paper and show your complete solutions. All prices and rates are hypothetical. Submit your work in the Assignments tab before the deadline your teacher sets."],
                ["h", "Tasks"],
                ["bullet", "1. Ben buys 200 shares at PHP 45 each and later sells them at PHP 52 each. How much does he gain, ignoring fees?"],
                ["bullet", "2. While he owned them, the company paid PHP 1.20 per share. Find his total dividends and the dividend yield based on a PHP 52 share price."],
                ["bullet", "3. A PHP 200,000 bond pays a 5% coupon once a year for 5 years. Find each coupon and the total coupons received."],
                ["bullet", "4. Find the monthly payment on a PHP 60,000 loan at 12% compounded monthly for 12 months and for 24 months. Compare the total interest."],
                ["bullet", "5. Classify as business or consumer loan: a tricycle driver's loan for a new sidecar, a tuition loan, a sari-sari store's loan for stocks of goods."],
                ["h", "How your work is checked (20 points)"],
                ["table", {
                    widths: [0.75, 0.25],
                    labels: false,
                    rows: [
                        ["Criterion", "Points"],
                        ["Correct answers", "10"],
                        ["Complete solution shown for each task", "6"],
                        ["Neat and organized work", "4"]
                    ]
                }]
            ],
            activityKey: [
                ["h", "Answers"],
                ["term", "1", "200(52 - 45) = PHP 1,400."],
                ["term", "2", "200 x 1.20 = PHP 240; yield = 1.20 / 52, about 2.31%."],
                ["term", "3", "200,000(0.05) = PHP 10,000 per year; PHP 50,000 in all."],
                ["term", "4", "12 months: R = PHP 5,330.93 (interest PHP 3,971.16). 24 months: R = PHP 2,824.41 (interest PHP 7,785.84). The longer loan costs more."],
                ["term", "5", "Business, consumer, business."]
            ],
            quiz: [
                {
                    question: "Which statement best describes a bond?",
                    choices: ["It is part ownership of a company.", "It is a loan from the investor to the issuer that pays interest and is repaid at maturity.", "It pays dividends only when the company earns a profit.", "It has no maturity date."],
                    answer: 1,
                    explanation: "A bondholder lends money to the issuer and receives coupons plus the face value at maturity. The other choices describe stocks."
                },
                {
                    question: "A stock pays an annual dividend of PHP 1.80 per share and sells for PHP 36. What is its dividend yield?",
                    choices: ["2%", "1.8%", "5%", "20%"],
                    answer: 2,
                    explanation: "Dividend yield = 1.80 / 36 = 0.05 = 5%. Dividing 36 by 1.80 gives 20, which is the reciprocal."
                },
                {
                    question: "A PHP 50,000 bond has an 8% coupon rate paid semi-annually. How much is each coupon payment?",
                    choices: ["PHP 4,000", "PHP 2,000", "PHP 400", "PHP 8,000"],
                    answer: 1,
                    explanation: "The annual interest is 50,000(0.08) = PHP 4,000, paid in two equal parts: PHP 2,000 every 6 months."
                },
                {
                    question: "Which of these is a consumer loan?",
                    choices: ["A loan to buy a refrigerator for the family home", "A loan to buy inventory for a sari-sari store", "A loan to buy a new engine for a jeepney operator", "A loan to buy an oven for a bakery"],
                    answer: 0,
                    explanation: "A consumer loan is for personal or household use. The other loans are for business purposes."
                },
                {
                    question: "What is the monthly payment on a PHP 20,000 loan at 18% compounded monthly, payable in 12 months?",
                    choices: ["PHP 1,666.67", "PHP 1,966.67", "PHP 1,992.70", "PHP 1,833.60"],
                    answer: 3,
                    explanation: "j = 0.015 and n = 12: R = 20,000(0.015) / (1 - 1.015^(-12)) = PHP 1,833.60. PHP 1,666.67 ignores interest entirely."
                }
            ]
        },
        {
            title: "Propositions and Logical Connectives",
            description: "Propositions, negation, conjunction, disjunction, and conditionals",
            term: "3rd Quarter",
            assignment: "Propositions and Logical Connectives Activity",
            handout: {
                objectives: [
                    "identify propositions and give their truth values;",
                    "write compound propositions using the symbols for negation, conjunction, disjunction, conditional, and biconditional;",
                    "determine the truth value of a compound proposition;",
                    "write the converse, inverse, and contrapositive of a conditional."
                ],
                content: [
                    ["h", "1. Propositions"],
                    ["p", "A proposition is a declarative sentence that is either true or false, but not both. Its truth value is T (true) or F (false). Propositions are named with letters such as p, q, and r."],
                    ["term", "Propositions", "\"Manila is the capital of the Philippines.\" (T)  \"5 + 3 = 9.\" (F)"],
                    ["term", "Not propositions", "\"Close the door.\" (a command)  \"What time is it?\" (a question)  \"x + 2 = 5\" (an open sentence; its truth depends on x)"],
                    ["p", "A simple proposition expresses one idea. A compound proposition joins simple propositions with logical connectives."],
                    ["h", "2. Logical connectives"],
                    ["table", {
                        widths: [0.2, 0.15, 0.25, 0.4],
                        labels: true,
                        rows: [
                            ["Connective", "Symbol", "Read as", "True when"],
                            ["Negation", "~p", "not p", "p is false"],
                            ["Conjunction", "p ^ q", "p and q", "both are true"],
                            ["Disjunction", "p v q", "p or q", "at least one is true"],
                            ["Conditional", "p -> q", "if p, then q", "except when p is T and q is F"],
                            ["Biconditional", "p <-> q", "p if and only if q", "both have the same truth value"]
                        ]
                    }],
                    ["p", "In p -> q, p is the hypothesis (antecedent) and q is the conclusion (consequent)."],
                    ["h", "3. Worked example"],
                    ["p", "Let p: \"7 is a prime number.\" (T) and q: \"7 is an even number.\" (F)."],
                    ["term", "~q", "\"7 is not an even number.\" T"],
                    ["term", "p ^ q", "T and F gives F."],
                    ["term", "p v q", "T or F gives T."],
                    ["term", "p -> q", "\"If 7 is prime, then 7 is even.\" T -> F gives F."],
                    ["term", "q -> p", "F -> T gives T."],
                    ["term", "p <-> q", "T and F differ, so F."],
                    ["h", "4. Converse, inverse, and contrapositive"],
                    ["p", "Start with the true conditional p -> q: \"If a number is divisible by 4, then it is even.\""],
                    ["table", {
                        widths: [0.2, 0.15, 0.5, 0.15],
                        labels: true,
                        rows: [
                            ["Statement", "Form", "Example", "Truth"],
                            ["Converse", "q -> p", "If a number is even, then it is divisible by 4.", "F (6)"],
                            ["Inverse", "~p -> ~q", "If a number is not divisible by 4, then it is not even.", "F (6)"],
                            ["Contrapositive", "~q -> ~p", "If a number is not even, then it is not divisible by 4.", "T"]
                        ]
                    }],
                    ["note", "A conditional is false only when the hypothesis is true and the conclusion is false. A conditional and its contrapositive always have the same truth value; the converse and the inverse may not."]
                ],
                questions: [
                    "Is \"Please submit your project.\" a proposition? Explain.",
                    "Let p: \"2 + 2 = 4\" and q: \"The Sun rises in the west.\" What is the truth value of p -> q?",
                    "Let p: \"It is raining\" and q: \"I bring an umbrella.\" Write ~p v q in words.",
                    "Write the contrapositive of \"If x = 3, then x^2 = 9.\""
                ],
                answers: [
                    "No. It is a request (command), so it is neither true nor false.",
                    "False, because the hypothesis p is true and the conclusion q is false.",
                    "\"It is not raining or I bring an umbrella.\"",
                    "\"If x^2 is not equal to 9, then x is not equal to 3.\""
                ]
            },
            activity: [
                ["p", "This Learning Activity is your class assignment, \"Propositions and Logical Connectives Activity\". Work on paper and show your complete solutions. Submit your work in the Assignments tab before the deadline your teacher sets."],
                ["h", "Tasks"],
                ["bullet", "1. Which are propositions? (a) \"Cebu is an island.\" (b) \"Is it Friday?\" (c) \"10 is a prime number.\" (d) \"Open your books.\" (e) \"y - 4 = 1\""],
                ["bullet", "2. Let p be true, q be false, and r be true. Find the truth value of: (a) p ^ q (b) ~p v r (c) q -> r (d) p -> q (e) (p ^ r) <-> q"],
                ["bullet", "3. Let p: \"I finish my homework\" and q: \"I play basketball.\" Write in words: p -> q, ~q, and p ^ ~q."],
                ["bullet", "4. Write the converse, inverse, and contrapositive of \"If a polygon is a square, then it has four sides,\" and give the truth value of each."],
                ["h", "How your work is checked (20 points)"],
                ["table", {
                    widths: [0.75, 0.25],
                    labels: false,
                    rows: [
                        ["Criterion", "Points"],
                        ["Correct answers", "10"],
                        ["Complete solution shown for each task", "6"],
                        ["Neat and organized work", "4"]
                    ]
                }]
            ],
            activityKey: [
                ["h", "Answers"],
                ["term", "1", "(a) and (c) are propositions (T and F). (b) is a question, (d) is a command, and (e) is an open sentence."],
                ["term", "2", "(a) F  (b) T  (c) T  (d) F  (e) F"],
                ["term", "3", "\"If I finish my homework, then I play basketball.\" \"I do not play basketball.\" \"I finish my homework and I do not play basketball.\""],
                ["term", "4", "Converse: \"If a polygon has four sides, then it is a square.\" (F: a rectangle) Inverse: \"If a polygon is not a square, then it does not have four sides.\" (F) Contrapositive: \"If a polygon does not have four sides, then it is not a square.\" (T)"]
            ],
            quiz: [
                {
                    question: "Which sentence is a proposition?",
                    choices: ["Is it raining?", "Mount Apo is the highest mountain in the Philippines.", "Please be quiet.", "x + 5 = 12"],
                    answer: 1,
                    explanation: "It is a declarative sentence with a definite truth value. A question, a command, and an open sentence are not propositions."
                },
                {
                    question: "If p is true and q is false, what is the truth value of p -> q?",
                    choices: ["True", "False", "It cannot be determined", "Both true and false"],
                    answer: 1,
                    explanation: "A conditional is false exactly when its hypothesis is true and its conclusion is false."
                },
                {
                    question: "What is the truth value of \"If 2 + 2 = 5, then the Moon is made of cheese\"?",
                    choices: ["True, because the hypothesis is false", "False, because the conclusion is false", "False, because both parts are false", "It is not a proposition"],
                    answer: 0,
                    explanation: "When the hypothesis is false, the conditional is true no matter what the conclusion is."
                },
                {
                    question: "What is the contrapositive of \"If it rains, then the road is wet\"?",
                    choices: ["If the road is wet, then it rains.", "If it does not rain, then the road is not wet.", "It rains and the road is not wet.", "If the road is not wet, then it does not rain."],
                    answer: 3,
                    explanation: "The contrapositive of p -> q is ~q -> ~p. The first choice is the converse and the second is the inverse."
                },
                {
                    question: "When is the biconditional p <-> q true?",
                    choices: ["Only when both p and q are true", "When at least one of p and q is true", "When p and q have the same truth value", "When p and q have different truth values"],
                    answer: 2,
                    explanation: "p <-> q is true when both are true or both are false, that is, when they have the same truth value."
                }
            ]
        },
        {
            title: "Truth Tables and Valid Arguments",
            description: "Tautologies, rules of inference, and fallacies",
            term: "3rd Quarter",
            assignment: "Truth Tables and Valid Arguments Activity",
            handout: {
                objectives: [
                    "construct truth tables for compound propositions;",
                    "classify a proposition as a tautology, a contradiction, or a contingency;",
                    "determine whether an argument is valid using a truth table or a rule of inference;",
                    "recognize the fallacies of affirming the consequent and denying the antecedent."
                ],
                content: [
                    ["h", "1. Constructing a truth table"],
                    ["p", "A truth table lists every possible combination of truth values. With n simple propositions there are 2^n rows: 4 rows for p and q, 8 rows for p, q, and r. Build the compound one column at a time."],
                    ["table", {
                        widths: [0.15, 0.15, 0.2, 0.25, 0.25],
                        labels: false,
                        rows: [
                            ["p", "q", "~p", "~p v q", "p -> q"],
                            ["T", "T", "F", "T", "T"],
                            ["T", "F", "F", "F", "F"],
                            ["F", "T", "T", "T", "T"],
                            ["F", "F", "T", "T", "T"]
                        ]
                    }],
                    ["p", "The last two columns match in every row, so p -> q and ~p v q are logically equivalent."],
                    ["h", "2. Tautology, contradiction, contingency"],
                    ["term", "Tautology", "always true, e.g. p v ~p."],
                    ["term", "Contradiction", "always false, e.g. p ^ ~p."],
                    ["term", "Contingency", "true in some rows and false in others, e.g. p -> q."],
                    ["h", "3. Valid arguments"],
                    ["p", "An argument has premises and a conclusion. It is valid if the conclusion is true in every case where all the premises are true. Equivalently, (premise 1 ^ premise 2 ^ ...) -> conclusion is a tautology."],
                    ["p", "Example: test the argument \"p -> q; p; therefore q.\""],
                    ["table", {
                        widths: [0.12, 0.12, 0.2, 0.26, 0.3],
                        labels: false,
                        rows: [
                            ["p", "q", "p -> q", "p ^ (p -> q)", "[p ^ (p -> q)] -> q"],
                            ["T", "T", "T", "T", "T"],
                            ["T", "F", "F", "F", "T"],
                            ["F", "T", "T", "F", "T"],
                            ["F", "F", "T", "F", "T"]
                        ]
                    }],
                    ["p", "The last column is all T, so the argument is valid."],
                    ["h", "4. Rules of inference (valid forms)"],
                    ["table", {
                        widths: [0.3, 0.3, 0.4],
                        labels: true,
                        rows: [
                            ["Rule", "Form", "Example"],
                            ["Modus ponens", "p -> q; p; so q", "If it rains, the game is moved. It rains. So the game is moved."],
                            ["Modus tollens", "p -> q; ~q; so ~p", "If it rains, the road is wet. The road is not wet. So it did not rain."],
                            ["Hypothetical syllogism", "p -> q; q -> r; so p -> r", "If I study, I pass. If I pass, I graduate. So if I study, I graduate."],
                            ["Disjunctive syllogism", "p v q; ~p; so q", "It is red or blue. It is not red. So it is blue."]
                        ]
                    }],
                    ["h", "5. Fallacies (invalid forms)"],
                    ["term", "Affirming the consequent", "p -> q; q; so p. \"If it rained, the ground is wet. The ground is wet. So it rained.\" (A sprinkler could have wet it.)"],
                    ["term", "Denying the antecedent", "p -> q; ~p; so ~q. \"If it rained, the ground is wet. It did not rain. So the ground is not wet.\""],
                    ["note", "Validity is about form, not content. A valid argument with a false premise can have a false conclusion; an argument is sound only if it is valid and all its premises are true."]
                ],
                questions: [
                    "How many rows does a truth table with three simple propositions need?",
                    "Is (p ^ q) -> p a tautology? Explain.",
                    "Name the rule: \"If I study, I pass. I did not pass. Therefore, I did not study.\"",
                    "Is this argument valid? \"If a number is divisible by 6, then it is even. 14 is even. Therefore, 14 is divisible by 6.\""
                ],
                answers: [
                    "2^3 = 8 rows.",
                    "Yes. The only way a conditional is false is a true hypothesis with a false conclusion, but whenever p ^ q is true, p is true. Every row is T.",
                    "Modus tollens; the argument is valid.",
                    "No. It affirms the consequent, a fallacy. (14 is even but not divisible by 6.)"
                ]
            },
            activity: [
                ["p", "This Learning Activity is your class assignment, \"Truth Tables and Valid Arguments Activity\". Work on paper and show your complete solutions. Submit your work in the Assignments tab before the deadline your teacher sets."],
                ["h", "Tasks"],
                ["bullet", "1. Construct truth tables for ~(p ^ q) and ~p v ~q. Are they equivalent?"],
                ["bullet", "2. Construct the truth table of (p -> q) ^ (q -> p) and compare it with p <-> q."],
                ["bullet", "3. Classify each as a tautology, contradiction, or contingency: (a) p ^ ~p (b) (p ^ q) -> p (c) p -> (p ^ q)."],
                ["bullet", "4. Name the rule or fallacy, and say if the argument is valid: (a) \"If it is a holiday, the mall is crowded. It is a holiday. So the mall is crowded.\" (b) \"I take the jeep or the bus. I did not take the jeep. So I took the bus.\" (c) \"If you are a Grade 11 student, you take General Mathematics. You are not a Grade 11 student. So you do not take General Mathematics.\""],
                ["h", "How your work is checked (20 points)"],
                ["table", {
                    widths: [0.75, 0.25],
                    labels: false,
                    rows: [
                        ["Criterion", "Points"],
                        ["Correct answers", "10"],
                        ["Complete solution shown for each task", "6"],
                        ["Neat and organized work", "4"]
                    ]
                }]
            ],
            activityKey: [
                ["h", "Answers"],
                ["term", "1", "Both columns read F, T, T, T, so they are equivalent (De Morgan's law)."],
                ["term", "2", "Both columns read T, F, F, T, so they are equivalent."],
                ["term", "3", "(a) Contradiction (b) Tautology (c) Contingency: it is F when p is T and q is F."],
                ["term", "4", "(a) Modus ponens, valid. (b) Disjunctive syllogism, valid. (c) Denying the antecedent, invalid."]
            ],
            quiz: [
                {
                    question: "How many rows does a truth table with four simple propositions need?",
                    choices: ["8", "16", "4", "32"],
                    answer: 1,
                    explanation: "Each proposition can be T or F, so there are 2^4 = 16 combinations."
                },
                {
                    question: "Which of these is a tautology?",
                    choices: ["p ^ ~p", "p -> q", "p v q", "p v ~p"],
                    answer: 3,
                    explanation: "Either p or its negation is true in every row, so p v ~p is always true. p ^ ~p is always false (a contradiction)."
                },
                {
                    question: "\"If it is a holiday, then classes are suspended. Today is a holiday. Therefore, classes are suspended.\" Which rule is this?",
                    choices: ["Modus tollens", "Disjunctive syllogism", "Modus ponens", "Affirming the consequent"],
                    answer: 2,
                    explanation: "The form p -> q; p; therefore q is modus ponens, a valid rule of inference."
                },
                {
                    question: "\"If Ana studies, then she passes. Ana passed. Therefore, Ana studied.\" What is true about this argument?",
                    choices: ["It is invalid: it affirms the consequent.", "It is valid by modus ponens.", "It is valid by modus tollens.", "It is invalid: it denies the antecedent."],
                    answer: 0,
                    explanation: "The form p -> q; q; therefore p is the fallacy of affirming the consequent. Ana could have passed for another reason."
                },
                {
                    question: "\"Either the store is open or it is a holiday. The store is not open. Therefore, it is a holiday.\" Which rule is this?",
                    choices: ["Hypothetical syllogism", "Disjunctive syllogism", "Modus tollens", "Denying the antecedent"],
                    answer: 1,
                    explanation: "The form p v q; ~p; therefore q is disjunctive syllogism, which is valid."
                }
            ]
        }
    ]
};
