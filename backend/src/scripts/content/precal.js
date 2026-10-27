// Pre-Calculus (PRECAL): eight modules, two per grading period.
// Format: see index.js.

export default {
    code: "PRECAL",
    modules: [
        {
            title: "Course Foundations",
            description: "Introduction to analytic geometry",
            term: "1st Quarter",
            assignment: "Analytic Geometry Task",
            // Handout: existing entry in ../handoutContent.js.
            activity: [
                ["p", "This activity is your Analytic Geometry Task. Do it on graphing paper, show all solutions, and submit a clear photo or scan in the Assignments tab."],
                ["h", "The triangle"],
                ["p", "Triangle ABC has vertices A(1, 1), B(5, 3), and C(3, 7)."],
                ["h", "What to do"],
                ["bullet", "1. Plot and label the triangle on a coordinate plane."],
                ["bullet", "2. Use the distance formula to find the lengths of AB, BC, and AC in simplest radical form."],
                ["bullet", "3. Find the slopes of AB, BC, and AC."],
                ["bullet", "4. Show in two ways that the triangle is a right triangle: using slopes, and using the Pythagorean theorem. Name the vertex of the right angle."],
                ["bullet", "5. Find the midpoint of each side."],
                ["bullet", "6. Write the equation of line AC in slope-intercept form and in general form."],
                ["bullet", "7. Write the equation of the line through B that is parallel to AC."],
                ["h", "How your work is checked"],
                ["table", {
                    widths: [0.6, 0.4],
                    labels: true,
                    rows: [
                        ["Criterion", "Points"],
                        ["Accurate graph with labels", "5"],
                        ["Correct lengths, slopes, and midpoints", "15"],
                        ["Complete right-triangle argument (both ways)", "10"],
                        ["Correct line equations", "10"],
                        ["Organized solutions with formulas shown", "10"]
                    ]
                }]
            ],
            quiz: [
                {
                    question: "What is the distance between (1, -2) and (7, 6)?",
                    choices: ["14", "sqrt(52)", "10", "100"],
                    answer: 2,
                    explanation: "d = sqrt((7 - 1)^2 + (6 - (-2))^2) = sqrt(36 + 64) = sqrt(100) = 10. Using 6 - 2 instead of 6 - (-2) gives sqrt(52)."
                },
                {
                    question: "What is the midpoint of the segment joining (-3, 5) and (7, -1)?",
                    choices: ["(2, 2)", "(5, -3)", "(4, 4)", "(10, -6)"],
                    answer: 0,
                    explanation: "M = ((-3 + 7) / 2, (5 + (-1)) / 2) = (4/2, 4/2) = (2, 2). Add the coordinates, then divide by 2."
                },
                {
                    question: "What is the slope of a line perpendicular to y = -3x + 2?",
                    choices: ["-3", "3", "-1/3", "1/3"],
                    answer: 3,
                    explanation: "Perpendicular slopes are negative reciprocals. The negative reciprocal of -3 is 1/3."
                },
                {
                    question: "Which is the equation of the line through (2, 5) with slope -2?",
                    choices: ["y = -2x + 1", "y = -2x + 9", "y = -2x + 5", "y = 2x + 1"],
                    answer: 1,
                    explanation: "Point-slope form: y - 5 = -2(x - 2), so y = -2x + 4 + 5 = -2x + 9. Check: -2(2) + 9 = 5."
                },
                {
                    question: "Which pair of lines is parallel?",
                    choices: ["y = 4x - 1 and y = -4x + 1", "y = 4x - 1 and y = -(1/4)x + 2", "y = 4x - 1 and 8x - 2y + 6 = 0", "y = 4x - 1 and x = 4"],
                    answer: 2,
                    explanation: "8x - 2y + 6 = 0 becomes y = 4x + 3, which has the same slope 4 and a different y-intercept. The second pair is perpendicular."
                }
            ]
        },
        {
            title: "Conic Sections",
            description: "Circles, parabolas, ellipses, and hyperbolas",
            term: "1st Quarter",
            assignment: "Conic Sections Worksheet",
            // Handout: existing entry in ../handoutContent.js.
            activity: [
                ["p", "This activity is your Conic Sections Worksheet. Answer on paper with complete solutions and a sketch for each item, then submit a clear photo or scan in the Assignments tab."],
                ["h", "Part A. Identify, convert, and find the key parts"],
                ["p", "For each equation, name the conic, write it in standard form (completing the square where needed), and give its key parts: center or vertex, radius, a, b, c, foci, directrix, or asymptotes as they apply."],
                ["bullet", "1. x^2 + y^2 + 8x - 2y - 8 = 0"],
                ["bullet", "2. y^2 = -16x"],
                ["bullet", "3. x^2/36 + y^2/20 = 1"],
                ["bullet", "4. y^2/9 - x^2/16 = 1"],
                ["bullet", "5. 4x^2 + 9y^2 - 16x + 18y - 11 = 0"],
                ["h", "Part B. Write the equation"],
                ["bullet", "6. The circle with center (2, -5) and radius 4."],
                ["bullet", "7. The parabola with vertex (0, 0) and focus (0, 3)."],
                ["h", "How your work is checked"],
                ["table", {
                    widths: [0.6, 0.4],
                    labels: true,
                    rows: [
                        ["Criterion", "Points"],
                        ["Correct identification of each conic", "7"],
                        ["Correct standard forms (completing the square shown)", "14"],
                        ["Correct key parts", "14"],
                        ["Sketches that match the equations", "10"],
                        ["Neat and complete solutions", "5"]
                    ]
                }]
            ],
            quiz: [
                {
                    question: "What are the center and radius of x^2 + y^2 - 4x + 6y - 3 = 0?",
                    choices: ["Center (-2, 3), r = 4", "Center (2, -3), r = 4", "Center (2, -3), r = 16", "Center (2, -3), r = sqrt(3)"],
                    answer: 1,
                    explanation: "(x^2 - 4x + 4) + (y^2 + 6y + 9) = 3 + 4 + 9 gives (x - 2)^2 + (y + 3)^2 = 16. The center is (2, -3) and r = sqrt(16) = 4."
                },
                {
                    question: "What is the focus of the parabola x^2 = 8y?",
                    choices: ["(2, 0)", "(0, 8)", "(0, -2)", "(0, 2)"],
                    answer: 3,
                    explanation: "x^2 = 4py with 4p = 8 gives p = 2. The parabola opens upward, so the focus is (0, 2)."
                },
                {
                    question: "What are the foci of the ellipse x^2/169 + y^2/144 = 1?",
                    choices: ["(+-5, 0)", "(0, +-5)", "(+-13, 0)", "(+-sqrt(313), 0)"],
                    answer: 0,
                    explanation: "a^2 = 169 is under x^2, so the major axis is horizontal. c = sqrt(169 - 144) = 5, giving foci (+-5, 0). Adding a^2 + b^2 is the hyperbola rule."
                },
                {
                    question: "What are the asymptotes of the hyperbola x^2/9 - y^2/4 = 1?",
                    choices: ["y = +-(3/2)x", "y = +-(4/9)x", "y = +-(2/3)x", "y = +-(9/4)x"],
                    answer: 2,
                    explanation: "Here a = 3 and b = 2, and for x^2/a^2 - y^2/b^2 = 1 the asymptotes are y = +-(b/a)x = +-(2/3)x."
                },
                {
                    question: "Which conic is 5x^2 + 3y^2 - 10x + 12y = 0?",
                    choices: ["Circle", "Parabola", "Hyperbola", "Ellipse"],
                    answer: 3,
                    explanation: "Both squared terms are present with the same sign but different coefficients (5 and 3), so it is an ellipse."
                }
            ]
        },
        {
            title: "Application and Review",
            description: "Performance tasks and assessment preparation",
            term: "2nd Quarter",
            assignment: "Parabola Problem Set",
            // Handout: existing entry in ../handoutContent.js.
            activity: [
                ["p", "This activity is your Parabola Problem Set. For each problem, draw a labeled diagram, set up coordinates, show your solution, and state the answer with units. Submit your work in the Assignments tab."],
                ["h", "Problems"],
                ["bullet", "1. A parabolic satellite dish is 80 cm wide and 20 cm deep. How far from the vertex should the receiver be placed?"],
                ["bullet", "2. A car headlight has a parabolic reflector 12 cm wide and 3 cm deep. Where should the bulb be placed?"],
                ["bullet", "3. A parabolic arch is 40 m wide at its base and 10 m high at the center. Place the vertex at (0, 10), write the equation of the arch, and find its height 10 m from the center."],
                ["bullet", "4. Write the equation of the parabola with vertex (2, -1) and focus (2, 3). Give its axis of symmetry and directrix."],
                ["bullet", "5. Write y^2 - 6y - 8x + 1 = 0 in standard form. Find the vertex, focus, and directrix, and sketch the graph."],
                ["h", "How your work is checked"],
                ["table", {
                    widths: [0.6, 0.4],
                    labels: true,
                    rows: [
                        ["Criterion", "Points"],
                        ["Clear diagram and coordinate setup for each problem", "10"],
                        ["Correct equations of the parabolas", "15"],
                        ["Correct final answers with units", "15"],
                        ["Complete and organized solutions", "10"]
                    ]
                }]
            ],
            quiz: [
                {
                    question: "A parabolic dish is 100 cm wide and 25 cm deep. How far from the vertex is the focus?",
                    choices: ["12.5 cm", "25 cm", "50 cm", "100 cm"],
                    answer: 1,
                    explanation: "Use x^2 = 4py through the rim point (50, 25): 2500 = 100p, so p = 25 cm."
                },
                {
                    question: "A parabolic arch is 30 m wide at the base and 9 m high at the center. How high is it 5 m from the center?",
                    choices: ["6 m", "7.5 m", "8 m", "3 m"],
                    answer: 2,
                    explanation: "With vertex (0, 9), x^2 = 4p(y - 9) passes through (15, 0): 225 = -36p, so x^2 = -25(y - 9). At x = 5: 25 = -25(y - 9), so y = 8 m."
                },
                {
                    question: "An elliptical whispering gallery has a = 5 m and b = 4 m. How far from the center are the foci?",
                    choices: ["sqrt(41) m", "9 m", "1 m", "3 m"],
                    answer: 3,
                    explanation: "For an ellipse, c = sqrt(a^2 - b^2) = sqrt(25 - 16) = 3 m. sqrt(41) would come from adding, which is the hyperbola rule."
                },
                {
                    question: "What is the equation of the parabola with vertex (0, 0) and focus (0, -2)?",
                    choices: ["x^2 = -8y", "y^2 = -8x", "x^2 = 8y", "x^2 = -2y"],
                    answer: 0,
                    explanation: "The focus is below the vertex, so the parabola opens downward: x^2 = 4py with p = -2 gives x^2 = -8y."
                },
                {
                    question: "Why is the receiver of a satellite dish placed at the focus?",
                    choices: ["The focus is the deepest point of the dish.", "The focus is at the center of the rim.", "Signals arriving parallel to the axis reflect off the dish to the focus.", "The focus is where the dish is strongest."],
                    answer: 2,
                    explanation: "This reflective property of the parabola collects all incoming parallel signals at one point, the focus."
                }
            ]
        },
        {
            title: "Systems of Nonlinear Equations",
            description: "Solving systems involving conic sections",
            term: "2nd Quarter",
            assignment: "Systems of Nonlinear Equations Activity",
            handout: {
                objectives: [
                    "describe a system of nonlinear equations and its possible number of solutions;",
                    "solve a system by substitution;",
                    "solve a system by elimination;",
                    "solve real-life problems using systems of nonlinear equations."
                ],
                content: [
                    ["h", "1. What is a nonlinear system?"],
                    ["p", "A system of nonlinear equations has at least one equation that is not linear, such as the equation of a conic. Its real solutions are the points where the graphs intersect."],
                    ["table", {
                        widths: [0.55, 0.45],
                        labels: true,
                        rows: [
                            ["Graphs in the system", "Possible number of real solutions"],
                            ["A line and a circle", "0, 1, or 2"],
                            ["A line and a parabola, ellipse, or hyperbola", "0, 1, or 2"],
                            ["Two different conics", "0, 1, 2, 3, or 4"]
                        ]
                    }],
                    ["h", "2. Substitution"],
                    ["p", "Solve one equation for one variable (usually the linear one) and substitute into the other."],
                    ["term", "Example", "x^2 + y^2 = 25 and x + y = 7."],
                    ["term", "Substitute", "y = 7 - x, so x^2 + (7 - x)^2 = 25. Then 2x^2 - 14x + 49 = 25, so 2x^2 - 14x + 24 = 0, or x^2 - 7x + 12 = 0."],
                    ["term", "Solve", "(x - 3)(x - 4) = 0, so x = 3 or x = 4. Then y = 4 or y = 3. Solutions: (3, 4) and (4, 3)."],
                    ["h", "3. Elimination"],
                    ["p", "When both equations have the same squared terms, add or subtract them to eliminate a variable."],
                    ["term", "Example", "x^2 + y^2 = 13 and x^2 - y^2 = 5."],
                    ["term", "Add", "2x^2 = 18, so x^2 = 9 and x = +-3. Then y^2 = 13 - 9 = 4, so y = +-2."],
                    ["term", "Solutions", "(3, 2), (3, -2), (-3, 2), and (-3, -2): the circle and hyperbola meet at four points."],
                    ["h", "4. A line and a parabola"],
                    ["p", "y = x^2 - 1 and y = x + 1: set x^2 - 1 = x + 1, so x^2 - x - 2 = 0 and (x - 2)(x + 1) = 0. Solutions: (2, 3) and (-1, 0)."],
                    ["p", "If the resulting quadratic has a double root, the line is tangent. For y = x^2 - 4x + 5 and y = 2x - 4: x^2 - 6x + 9 = 0, so x = 3 only, and the single solution is (3, 2)."],
                    ["h", "5. Application"],
                    ["p", "A rectangular garden has an area of 48 m^2 and a perimeter of 28 m. Let the sides be x and y: xy = 48 and 2x + 2y = 28, so y = 14 - x. Then x(14 - x) = 48, so x^2 - 14x + 48 = 0 and (x - 6)(x - 8) = 0. The garden is 6 m by 8 m."],
                    ["note", "Check every solution in both original equations. Reject values that lead to impossible results, such as x^2 = -5, which has no real solution."]
                ],
                questions: [
                    "Solve the system x^2 + y^2 = 10 and y = x + 2.",
                    "What is the greatest number of points where a circle and an ellipse can intersect?",
                    "Solve the system x^2 + y^2 = 20 and y = x^2.",
                    "Two numbers have a sum of 15 and a product of 56. Find the numbers."
                ],
                answers: [
                    "x^2 + (x + 2)^2 = 10 gives x^2 + 2x - 3 = 0, so x = 1 or x = -3. Solutions: (1, 3) and (-3, -1).",
                    "Four points.",
                    "Substitute x^2 = y: y + y^2 = 20, so y = 4 or y = -5. y = -5 gives x^2 = -5 (no real x), so the solutions are (2, 4) and (-2, 4).",
                    "x + y = 15 and xy = 56 give x^2 - 15x + 56 = 0, so the numbers are 7 and 8."
                ]
            },
            activity: [
                ["p", "This Learning Activity is your class assignment, \"Systems of Nonlinear Equations Activity\". Work on paper and show your complete solutions. Submit your work in the Assignments tab before the deadline your teacher sets."],
                ["h", "Tasks"],
                ["bullet", "1. Solve by substitution: x^2 + y^2 = 25 and y = x - 1."],
                ["bullet", "2. Solve by elimination: 2x^2 + y^2 = 17 and x^2 - y^2 = -5."],
                ["bullet", "3. Solve: y = x^2 - 2x and y = x."],
                ["bullet", "4. Solve: x^2 + y^2 = 8 and y = x + 4. What does the number of solutions tell you about the line?"],
                ["bullet", "5. A rectangle has an area of 12 cm^2 and a perimeter of 14 cm. Find its dimensions."],
                ["bullet", "6. Sketch the graphs for Tasks 1 and 3 to confirm your solutions."],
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
                ["term", "1", "x^2 - x - 12 = 0, so x = 4 or x = -3: (4, 3) and (-3, -4)."],
                ["term", "2", "Adding gives 3x^2 = 12, so x = +-2 and y^2 = 9: (2, 3), (2, -3), (-2, 3), (-2, -3)."],
                ["term", "3", "x^2 - 3x = 0, so x = 0 or x = 3: (0, 0) and (3, 3)."],
                ["term", "4", "2x^2 + 8x + 8 = 0 gives x = -2 only: (-2, 2). The line is tangent to the circle."],
                ["term", "5", "xy = 12 and x + y = 7: 3 cm by 4 cm."]
            ],
            quiz: [
                {
                    question: "What are the solutions of the system y = x^2 and y = 2x + 3?",
                    choices: ["(3, 9) and (-1, 1)", "(3, 9) only", "(-3, 9) and (1, 1)", "(9, 3) and (1, -1)"],
                    answer: 0,
                    explanation: "x^2 = 2x + 3 gives x^2 - 2x - 3 = 0, so x = 3 or x = -1, and y = 9 or y = 1. Both points satisfy both equations."
                },
                {
                    question: "What is the greatest number of points where a line can intersect a circle?",
                    choices: ["1", "2", "3", "4"],
                    answer: 1,
                    explanation: "Substituting the line into the circle gives a quadratic equation, which has at most 2 real roots."
                },
                {
                    question: "How many real solutions does the system x^2 + y^2 = 4 and y = 3 have?",
                    choices: ["2", "4", "1", "0"],
                    answer: 3,
                    explanation: "Substituting gives x^2 = 4 - 9 = -5, which has no real solution. The line y = 3 lies above the circle of radius 2."
                },
                {
                    question: "A rectangle has an area of 48 m^2 and a perimeter of 28 m. What are its dimensions?",
                    choices: ["4 m by 12 m", "3 m by 16 m", "6 m by 8 m", "7 m by 7 m"],
                    answer: 2,
                    explanation: "xy = 48 and x + y = 14 give x^2 - 14x + 48 = 0, so the sides are 6 m and 8 m. 4 by 12 has the right area but a perimeter of 32 m."
                },
                {
                    question: "In solving x^2 + y^2 = 20 and y = x^2, you get y = 4 or y = -5. Why is y = -5 rejected?",
                    choices: ["Because negative numbers cannot be solutions", "Because it gives x^2 = -5, which has no real solution", "Because it does not satisfy x^2 + y^2 = 20 for any x", "Because a system can have only one solution"],
                    answer: 1,
                    explanation: "Since y = x^2, y = -5 would need x^2 = -5, which no real number satisfies. Only y = 4, with x = +-2, works."
                }
            ]
        },
        {
            title: "Sequences and Series",
            description: "Arithmetic and geometric sequences and series",
            term: "3rd Quarter",
            assignment: "Sequences and Series Activity",
            handout: {
                objectives: [
                    "write the terms of a sequence and evaluate a series in sigma notation;",
                    "find the nth term and the sum of the first n terms of an arithmetic sequence;",
                    "find the nth term and the sum of a geometric sequence, including an infinite geometric series;",
                    "solve real-life problems involving sequences and series."
                ],
                content: [
                    ["h", "1. Sequences, series, and sigma notation"],
                    ["p", "A sequence is an ordered list of numbers called terms: a_1, a_2, a_3, and so on. A series is the sum of the terms of a sequence. Sigma notation writes a series compactly."],
                    ["term", "Example", "The sum of (2k + 1) for k = 1 to 5 is 3 + 5 + 7 + 9 + 11 = 35."],
                    ["h", "2. Arithmetic sequences"],
                    ["p", "Each term is found by adding the same common difference d to the previous term."],
                    ["bullet", "nth term: a_n = a_1 + (n - 1)d"],
                    ["bullet", "Sum of n terms: S_n = (n/2)(a_1 + a_n) = (n/2)[2a_1 + (n - 1)d]"],
                    ["term", "Example", "3, 7, 11, 15, ...: d = 4. a_20 = 3 + 19(4) = 79, and S_20 = (20/2)(3 + 79) = 820."],
                    ["h", "3. Geometric sequences"],
                    ["p", "Each term is found by multiplying the previous term by the same common ratio r."],
                    ["bullet", "nth term: a_n = a_1 r^(n - 1)"],
                    ["bullet", "Sum of n terms: S_n = a_1(1 - r^n) / (1 - r), r not equal to 1"],
                    ["bullet", "Infinite series: S = a_1 / (1 - r), only when -1 < r < 1"],
                    ["term", "Example", "2, 6, 18, ...: r = 3. a_8 = 2(3^7) = 4,374, and S_8 = 2(1 - 3^8) / (1 - 3) = 6,560."],
                    ["term", "Infinite", "12 + 6 + 3 + ...: r = 1/2, so S = 12 / (1 - 1/2) = 24."],
                    ["table", {
                        widths: [0.2, 0.4, 0.4],
                        labels: true,
                        rows: [
                            ["", "Arithmetic", "Geometric"],
                            ["Pattern", "add d", "multiply by r"],
                            ["Test", "a_(n+1) - a_n is constant", "a_(n+1) / a_n is constant"],
                            ["Example", "5, 8, 11, 14, ...", "3, 6, 12, 24, ..."]
                        ]
                    }],
                    ["h", "4. Other sequences"],
                    ["term", "Harmonic", "the reciprocals of an arithmetic sequence: 1, 1/2, 1/3, 1/4, ..."],
                    ["term", "Fibonacci", "each term is the sum of the two before it: 1, 1, 2, 3, 5, 8, 13, ..."],
                    ["h", "5. Application"],
                    ["p", "Mia saves PHP 50 in the first week and PHP 20 more each week after that. In week 10 she saves 50 + 9(20) = PHP 230. Her total after 10 weeks is (10/2)(50 + 230) = PHP 1,400."],
                    ["note", "First decide the type: subtract consecutive terms to look for a common difference, or divide them to look for a common ratio. An infinite geometric series has a sum only if -1 < r < 1."]
                ],
                questions: [
                    "Find the 10th term of 5, 8, 11, ...",
                    "Find the sum of the first 50 positive integers.",
                    "Find the sum of the infinite series 9 + 3 + 1 + ...",
                    "Find the 5th term of the geometric sequence with a_1 = 3 and r = -2."
                ],
                answers: [
                    "a_10 = 5 + 9(3) = 32.",
                    "S_50 = (50/2)(1 + 50) = 1,275.",
                    "r = 1/3, so S = 9 / (1 - 1/3) = 13.5.",
                    "a_5 = 3(-2)^4 = 48."
                ]
            },
            activity: [
                ["p", "This Learning Activity is your class assignment, \"Sequences and Series Activity\". Work on paper and show your complete solutions. Submit your work in the Assignments tab before the deadline your teacher sets."],
                ["h", "Tasks"],
                ["bullet", "1. For -4, -1, 2, ..., find a_15 and S_15."],
                ["bullet", "2. For 5, 10, 20, ..., find a_10 and S_10."],
                ["bullet", "3. Find the sum of the infinite series 18 - 6 + 2 - ..."],
                ["bullet", "4. In an arithmetic sequence, a_5 = 17 and a_12 = 38. Find d and a_1."],
                ["bullet", "5. Evaluate the sum of k^2 for k = 1 to 4."],
                ["bullet", "6. A theater has 20 rows. The first row has 15 seats, and each row has 2 more seats than the row in front. How many seats are in the last row, and in the whole theater?"],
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
                ["term", "1", "d = 3: a_15 = -4 + 14(3) = 38; S_15 = (15/2)(-4 + 38) = 255."],
                ["term", "2", "r = 2: a_10 = 5(2^9) = 2,560; S_10 = 5(2^10 - 1) = 5,115."],
                ["term", "3", "r = -1/3: S = 18 / (1 + 1/3) = 13.5."],
                ["term", "4", "7d = 38 - 17 = 21, so d = 3 and a_1 = 17 - 4(3) = 5."],
                ["term", "5", "1 + 4 + 9 + 16 = 30."],
                ["term", "6", "Last row: 15 + 19(2) = 53 seats. Total: (20/2)(15 + 53) = 680 seats."]
            ],
            quiz: [
                {
                    question: "An arithmetic sequence has a_1 = 7 and d = -3. What is a_10?",
                    choices: ["-23", "-20", "34", "-17"],
                    answer: 1,
                    explanation: "a_10 = 7 + (10 - 1)(-3) = 7 - 27 = -20. Using 10 instead of n - 1 = 9 gives -23."
                },
                {
                    question: "What is the sum of the first 100 positive integers?",
                    choices: ["5,000", "10,100", "5,050", "4,950"],
                    answer: 2,
                    explanation: "S_100 = (100/2)(1 + 100) = 50(101) = 5,050."
                },
                {
                    question: "Which sequence is geometric?",
                    choices: ["2, 4, 6, 8, ...", "1, 4, 9, 16, ...", "1, 1, 2, 3, 5, ...", "81, 27, 9, 3, ..."],
                    answer: 3,
                    explanation: "Each term of 81, 27, 9, 3 is the previous term times 1/3, a common ratio. 2, 4, 6, 8 has a common difference instead."
                },
                {
                    question: "What is the sum of the infinite geometric series 9 + 3 + 1 + ...?",
                    choices: ["13.5", "13", "27", "It has no sum."],
                    answer: 0,
                    explanation: "r = 1/3 is between -1 and 1, so S = 9 / (1 - 1/3) = 9 / (2/3) = 13.5."
                },
                {
                    question: "What is the sum of the first 6 terms of 1, 2, 4, 8, ...?",
                    choices: ["32", "64", "63", "127"],
                    answer: 2,
                    explanation: "a_1 = 1 and r = 2: S_6 = 1(1 - 2^6) / (1 - 2) = 63. The value 32 is the 6th term, not the sum."
                }
            ]
        },
        {
            title: "Mathematical Induction and the Binomial Theorem",
            description: "Proof by induction and binomial expansion",
            term: "3rd Quarter",
            assignment: "Mathematical Induction and the Binomial Theorem Activity",
            handout: {
                objectives: [
                    "explain the steps of a proof by mathematical induction;",
                    "prove simple summation formulas by mathematical induction;",
                    "expand a binomial using Pascal's triangle and the binomial theorem;",
                    "find a specified term of a binomial expansion."
                ],
                content: [
                    ["h", "1. Mathematical induction"],
                    ["p", "Mathematical induction proves that a statement P(n) is true for every positive integer n. It works like a line of dominoes: if the first one falls, and each falling domino knocks over the next, then all of them fall."],
                    ["term", "Base case", "Show that P(1) is true."],
                    ["term", "Inductive hypothesis", "Assume that P(k) is true for some positive integer k."],
                    ["term", "Inductive step", "Using the hypothesis, prove that P(k + 1) is true."],
                    ["h", "2. Worked proof: 1 + 2 + 3 + ... + n = n(n + 1)/2"],
                    ["term", "Base case", "For n = 1, the left side is 1 and the right side is 1(2)/2 = 1. True."],
                    ["term", "Hypothesis", "Assume 1 + 2 + ... + k = k(k + 1)/2."],
                    ["term", "Step", "1 + 2 + ... + k + (k + 1) = k(k + 1)/2 + (k + 1) = (k + 1)(k/2 + 1) = (k + 1)(k + 2)/2, which is the formula with n = k + 1."],
                    ["p", "So the formula is true for n = 1, and whenever it is true for k it is true for k + 1. By induction, it is true for all positive integers n."],
                    ["h", "3. Pascal's triangle"],
                    ["p", "Each entry is the sum of the two entries above it. Row n gives the coefficients of (a + b)^n."],
                    ["table", {
                        widths: [0.3, 0.7],
                        labels: true,
                        rows: [
                            ["n", "Coefficients"],
                            ["0", "1"],
                            ["1", "1  1"],
                            ["2", "1  2  1"],
                            ["3", "1  3  3  1"],
                            ["4", "1  4  6  4  1"],
                            ["5", "1  5  10  10  5  1"]
                        ]
                    }],
                    ["h", "4. The binomial theorem"],
                    ["p", "(a + b)^n is the sum of C(n, r) a^(n - r) b^r for r = 0 to n, where C(n, r) = n! / [r!(n - r)!]. The expansion has n + 1 terms; the powers of a go down from n to 0 while the powers of b go up from 0 to n, and in each term the exponents add up to n."],
                    ["term", "Example", "(x + 2)^4 = x^4 + 4x^3(2) + 6x^2(4) + 4x(8) + 16 = x^4 + 8x^3 + 24x^2 + 32x + 16."],
                    ["term", "(r + 1)th term", "C(n, r) a^(n - r) b^r. The 5th term of (2x - 1)^6 uses r = 4: C(6, 4)(2x)^2(-1)^4 = 15(4x^2)(1) = 60x^2."],
                    ["note", "In the (r + 1)th term formula, r is one less than the term number. Keep the sign of b: in (x - 2)^n, the signs of the terms alternate."]
                ],
                questions: [
                    "Write the base case for proving 2 + 4 + 6 + ... + 2n = n(n + 1).",
                    "Expand (a - b)^3.",
                    "Find the coefficient of x^3 in (x + 3)^5.",
                    "How many terms are in the expansion of (a + b)^10?"
                ],
                answers: [
                    "For n = 1, the left side is 2 and the right side is 1(1 + 1) = 2, so the statement is true for n = 1.",
                    "a^3 - 3a^2 b + 3ab^2 - b^3.",
                    "The x^3 term uses r = 2: C(5, 2) x^3 (3)^2 = 10(9)x^3, so the coefficient is 90.",
                    "n + 1 = 11 terms."
                ]
            },
            activity: [
                ["p", "This Learning Activity is your class assignment, \"Mathematical Induction and the Binomial Theorem Activity\". Work on paper and show your complete solutions. Submit your work in the Assignments tab before the deadline your teacher sets."],
                ["h", "Tasks"],
                ["bullet", "1. Prove by induction: 1 + 3 + 5 + ... + (2n - 1) = n^2."],
                ["bullet", "2. Prove by induction: 3 + 7 + 11 + ... + (4n - 1) = n(2n + 1)."],
                ["bullet", "3. Write row 6 of Pascal's triangle."],
                ["bullet", "4. Expand (x - 2)^5 and (2x + 3)^3."],
                ["bullet", "5. Find the 4th term of (x + 2)^6."],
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
                ["term", "1", "Base: 1 = 1^2. Step: k^2 + (2(k + 1) - 1) = k^2 + 2k + 1 = (k + 1)^2."],
                ["term", "2", "Base: 3 = 1(3). Step: k(2k + 1) + (4(k + 1) - 1) = 2k^2 + 5k + 3 = (k + 1)(2k + 3) = (k + 1)(2(k + 1) + 1)."],
                ["term", "3", "1  6  15  20  15  6  1"],
                ["term", "4", "x^5 - 10x^4 + 40x^3 - 80x^2 + 80x - 32; 8x^3 + 36x^2 + 54x + 27."],
                ["term", "5", "r = 3: C(6, 3) x^3 (2)^3 = 20(8)x^3 = 160x^3."]
            ],
            quiz: [
                {
                    question: "What is the first step in a proof by mathematical induction?",
                    choices: ["Assume the statement is true for n = k.", "Prove the statement for n = k + 1.", "Show the statement is true for n = 1.", "Test the statement for many values of n."],
                    answer: 2,
                    explanation: "The base case shows that the statement holds for the first value, n = 1. Testing examples alone is not a proof."
                },
                {
                    question: "What is the value of C(7, 2)?",
                    choices: ["14", "21", "42", "35"],
                    answer: 1,
                    explanation: "C(7, 2) = 7! / (2! 5!) = (7 x 6) / 2 = 21. Forgetting to divide by 2! gives 42."
                },
                {
                    question: "What is the third term of the expansion of (x + y)^5?",
                    choices: ["10x^3y^2", "10x^2y^3", "5x^3y^2", "10x^4y"],
                    answer: 0,
                    explanation: "The third term uses r = 2: C(5, 2) x^3 y^2 = 10x^3y^2. 10x^2y^3 is the fourth term."
                },
                {
                    question: "How many terms are in the expansion of (2x - 5)^9?",
                    choices: ["9", "11", "18", "10"],
                    answer: 3,
                    explanation: "The expansion of a binomial to the nth power has n + 1 terms, so (2x - 5)^9 has 10 terms."
                },
                {
                    question: "In the inductive step, what do you do?",
                    choices: ["Prove the statement for n = 1.", "Prove the statement for n = 2 and n = 3.", "Assuming the statement is true for n = k, prove it is true for n = k + 1.", "Assume the statement is true for all n."],
                    answer: 2,
                    explanation: "The inductive step shows that truth for k forces truth for k + 1, which, with the base case, covers every positive integer."
                }
            ]
        },
        {
            title: "Angles and the Unit Circle",
            description: "Degree and radian measure and circular functions",
            term: "3rd Quarter",
            assignment: "Angles and the Unit Circle Activity",
            handout: {
                objectives: [
                    "convert angle measures between degrees and radians;",
                    "find coterminal and reference angles;",
                    "compute arc length and sector area;",
                    "find the values of the circular functions of special angles using the unit circle."
                ],
                content: [
                    ["h", "1. Angles in standard position"],
                    ["p", "An angle is in standard position when its vertex is at the origin and its initial side lies on the positive x-axis. Counterclockwise rotation gives a positive angle; clockwise rotation gives a negative angle."],
                    ["term", "Coterminal angles", "angles with the same terminal side: theta + 360k degrees (or theta + 2k pi), k an integer. 400 degrees is coterminal with 40 degrees; -45 degrees with 315 degrees."],
                    ["term", "Reference angle", "the acute angle between the terminal side and the x-axis. 150 degrees has reference angle 30 degrees; 225 degrees has 45 degrees; 300 degrees has 60 degrees."],
                    ["h", "2. Degrees and radians"],
                    ["p", "180 degrees = pi radians. To change degrees to radians, multiply by pi/180; to change radians to degrees, multiply by 180/pi."],
                    ["table", {
                        labels: true,
                        rows: [
                            ["Degrees", "30", "45", "60", "90", "180", "270", "360"],
                            ["Radians", "pi/6", "pi/4", "pi/3", "pi/2", "pi", "3pi/2", "2pi"]
                        ]
                    }],
                    ["term", "Examples", "150 degrees = 150(pi/180) = 5pi/6. 3pi/4 = (3pi/4)(180/pi) = 135 degrees. 2 radians is about 114.59 degrees."],
                    ["h", "3. Arc length and sector area"],
                    ["p", "For a circle of radius r and a central angle theta in radians: arc length s = r theta, and sector area A = (1/2) r^2 theta."],
                    ["term", "Example", "r = 10 cm and theta = 60 degrees = pi/3: s = 10pi/3, about 10.47 cm, and A = (1/2)(100)(pi/3) = 50pi/3, about 52.36 cm^2."],
                    ["h", "4. The unit circle"],
                    ["p", "The unit circle is x^2 + y^2 = 1. The terminal side of theta meets it at P(theta) = (cos theta, sin theta). Also tan theta = sin theta / cos theta, csc theta = 1/sin theta, sec theta = 1/cos theta, and cot theta = cos theta / sin theta, wherever the denominator is not zero."],
                    ["table", {
                        widths: [0.25, 0.25, 0.25, 0.25],
                        labels: true,
                        rows: [
                            ["theta", "sin theta", "cos theta", "tan theta"],
                            ["0", "0", "1", "0"],
                            ["pi/6 (30)", "1/2", "sqrt(3)/2", "sqrt(3)/3"],
                            ["pi/4 (45)", "sqrt(2)/2", "sqrt(2)/2", "1"],
                            ["pi/3 (60)", "sqrt(3)/2", "1/2", "sqrt(3)"],
                            ["pi/2 (90)", "1", "0", "undefined"]
                        ]
                    }],
                    ["h", "5. Other quadrants"],
                    ["p", "Find the value for the reference angle, then attach the sign for the quadrant: in Quadrant I all are positive; in II only sine (and cosecant); in III only tangent (and cotangent); in IV only cosine (and secant)."],
                    ["term", "Example", "210 degrees is in Quadrant III with reference angle 30 degrees: sin 210 = -1/2, cos 210 = -sqrt(3)/2, and tan 210 = sqrt(3)/3."],
                    ["note", "The formulas s = r theta and A = (1/2) r^2 theta need theta in radians. Check that your calculator is in the right mode (DEG or RAD)."]
                ],
                questions: [
                    "Convert 225 degrees to radians.",
                    "Find the angle between 0 and 360 degrees that is coterminal with 780 degrees.",
                    "Find the exact value of cos(2pi/3).",
                    "A circle has a radius of 6 cm. Find the arc length cut off by a central angle of 2 radians."
                ],
                answers: [
                    "225(pi/180) = 5pi/4.",
                    "780 - 2(360) = 60 degrees.",
                    "2pi/3 is in Quadrant II with reference angle pi/3, so cos(2pi/3) = -1/2.",
                    "s = r theta = 6(2) = 12 cm."
                ]
            },
            activity: [
                ["p", "This Learning Activity is your class assignment, \"Angles and the Unit Circle Activity\". Work on paper and show your complete solutions. Submit your work in the Assignments tab before the deadline your teacher sets."],
                ["h", "Tasks"],
                ["bullet", "1. Convert to radians: 120, 330, and -60 degrees. Convert to degrees: 5pi/3 and 7pi/6."],
                ["bullet", "2. For 480 degrees and -150 degrees, find the coterminal angle between 0 and 360 degrees and the reference angle."],
                ["bullet", "3. A bicycle wheel has a radius of 30 cm. How far does it roll in one full turn? A pizza slice is a sector with radius 12 cm and central angle 45 degrees. Find its arc length and area."],
                ["bullet", "4. Give exact values: sin 135, cos 240, tan 300, and sec 60 (angles in degrees)."],
                ["bullet", "5. Draw a large unit circle and label the points for all multiples of 30 and 45 degrees with their coordinates."],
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
                ["term", "1", "2pi/3, 11pi/6, -pi/3; 300 degrees and 210 degrees."],
                ["term", "2", "480: coterminal 120, reference 60. -150: coterminal 210, reference 30."],
                ["term", "3", "Wheel: 2pi(30) = 60pi, about 188.50 cm. Slice: s = 12(pi/4) = 3pi, about 9.42 cm; A = (1/2)(144)(pi/4) = 18pi, about 56.55 cm^2."],
                ["term", "4", "sqrt(2)/2, -1/2, -sqrt(3), and 2."]
            ],
            quiz: [
                {
                    question: "What is 135 degrees in radians?",
                    choices: ["3pi/4", "2pi/3", "5pi/4", "3pi/2"],
                    answer: 0,
                    explanation: "135(pi/180) = 3pi/4. Multiply by pi/180 to go from degrees to radians."
                },
                {
                    question: "Which angle is coterminal with 50 degrees?",
                    choices: ["130 degrees", "-50 degrees", "410 degrees", "230 degrees"],
                    answer: 2,
                    explanation: "Coterminal angles differ by a multiple of 360 degrees: 50 + 360 = 410 degrees."
                },
                {
                    question: "What is the exact value of sin(7pi/6)?",
                    choices: ["1/2", "-sqrt(3)/2", "sqrt(3)/2", "-1/2"],
                    answer: 3,
                    explanation: "7pi/6 (210 degrees) is in Quadrant III with reference angle pi/6. sin(pi/6) = 1/2, and sine is negative in Quadrant III."
                },
                {
                    question: "A circle has a radius of 5 cm. What is the arc length for a central angle of 1.2 radians?",
                    choices: ["15 cm", "6 cm", "4.17 cm", "0.24 cm"],
                    answer: 1,
                    explanation: "s = r theta = 5(1.2) = 6 cm. The value 15 is the sector area (1/2)(25)(1.2) in cm^2, not the arc length."
                },
                {
                    question: "In which quadrant is cos theta negative and sin theta positive?",
                    choices: ["Quadrant I", "Quadrant II", "Quadrant III", "Quadrant IV"],
                    answer: 1,
                    explanation: "On the unit circle, cos theta is the x-coordinate and sin theta the y-coordinate. x < 0 and y > 0 in Quadrant II."
                }
            ]
        },
        {
            title: "Trigonometric Functions and Identities",
            description: "Graphs, identities, and solving trigonometric equations",
            term: "3rd Quarter",
            assignment: "Trigonometric Functions and Identities Activity",
            handout: {
                objectives: [
                    "graph sine and cosine functions and identify their amplitude, period, and phase shift;",
                    "use the fundamental identities to simplify expressions and prove identities;",
                    "apply the sum, difference, and double-angle identities;",
                    "solve basic trigonometric equations."
                ],
                content: [
                    ["h", "1. Graphs of sine and cosine"],
                    ["p", "y = sin x and y = cos x repeat every 2pi (their period) and take values from -1 to 1. y = tan x has period pi and vertical asymptotes at x = pi/2 + k pi."],
                    ["p", "For y = A sin(Bx - C) + D or y = A cos(Bx - C) + D (with B > 0):"],
                    ["table", {
                        widths: [0.3, 0.3, 0.4],
                        labels: true,
                        rows: [
                            ["Feature", "Formula", "y = 3 sin(2x - pi) + 1"],
                            ["Amplitude", "|A|", "3"],
                            ["Period", "2pi / B", "pi"],
                            ["Phase shift", "C / B", "pi/2 to the right"],
                            ["Vertical shift", "D", "up 1"],
                            ["Range", "D - |A| to D + |A|", "-2 to 4"]
                        ]
                    }],
                    ["term", "Example", "y = 3 sin 2x has amplitude 3 and period pi. Key points: (0, 0), (pi/4, 3), (pi/2, 0), (3pi/4, -3), (pi, 0)."],
                    ["h", "2. Fundamental identities"],
                    ["term", "Reciprocal", "csc x = 1/sin x, sec x = 1/cos x, cot x = 1/tan x"],
                    ["term", "Quotient", "tan x = sin x / cos x, cot x = cos x / sin x"],
                    ["term", "Pythagorean", "sin^2 x + cos^2 x = 1; 1 + tan^2 x = sec^2 x; 1 + cot^2 x = csc^2 x"],
                    ["h", "3. Proving an identity: sec x - cos x = sin x tan x"],
                    ["p", "Work on the left side only: sec x - cos x = 1/cos x - cos x = (1 - cos^2 x) / cos x = sin^2 x / cos x = sin x (sin x / cos x) = sin x tan x."],
                    ["h", "4. Sum, difference, and double-angle identities"],
                    ["bullet", "sin(A + B) = sin A cos B + cos A sin B;  sin(A - B) = sin A cos B - cos A sin B"],
                    ["bullet", "cos(A + B) = cos A cos B - sin A sin B;  cos(A - B) = cos A cos B + sin A sin B"],
                    ["bullet", "sin 2x = 2 sin x cos x;  cos 2x = cos^2 x - sin^2 x = 1 - 2 sin^2 x = 2 cos^2 x - 1"],
                    ["term", "Example", "cos 75 degrees = cos(45 + 30) = cos 45 cos 30 - sin 45 sin 30 = (sqrt(2)/2)(sqrt(3)/2) - (sqrt(2)/2)(1/2) = (sqrt(6) - sqrt(2))/4, about 0.2588."],
                    ["h", "5. Solving trigonometric equations (0 <= x < 2pi)"],
                    ["term", "Linear", "2 sin x - 1 = 0 gives sin x = 1/2, so x = pi/6 or x = 5pi/6."],
                    ["term", "Quadratic", "2 cos^2 x - cos x - 1 = 0 factors as (2 cos x + 1)(cos x - 1) = 0. cos x = -1/2 gives x = 2pi/3 or 4pi/3; cos x = 1 gives x = 0."],
                    ["note", "An identity is true for every x where both sides are defined; an equation is true only for certain x. When proving an identity, transform one side until it matches the other, and do not move terms across the equal sign."]
                ],
                questions: [
                    "Find the amplitude and period of y = -2 cos 4x.",
                    "Simplify tan x cos x.",
                    "Find the exact value of sin 15 degrees.",
                    "Solve 2 cos x - sqrt(3) = 0 for 0 <= x < 2pi."
                ],
                answers: [
                    "Amplitude |-2| = 2; period 2pi/4 = pi/2.",
                    "tan x cos x = (sin x / cos x) cos x = sin x.",
                    "sin(45 - 30) = sin 45 cos 30 - cos 45 sin 30 = (sqrt(6) - sqrt(2))/4.",
                    "cos x = sqrt(3)/2, so x = pi/6 or x = 11pi/6."
                ]
            },
            activity: [
                ["p", "This Learning Activity is your class assignment, \"Trigonometric Functions and Identities Activity\". Work on paper and show your complete solutions. Submit your work in the Assignments tab before the deadline your teacher sets."],
                ["h", "Tasks"],
                ["bullet", "1. Sketch one period of y = 2 sin x, y = cos 2x, and y = -3 cos x. Give the amplitude, period, and range of each."],
                ["bullet", "2. For y = 4 sin(3x - pi) + 2, give the amplitude, period, phase shift, vertical shift, and range."],
                ["bullet", "3. Prove: (a) cot x sec x = csc x  (b) (sin x + cos x)^2 = 1 + sin 2x."],
                ["bullet", "4. If sin x = 3/5 and x is in Quadrant II, find cos x, tan x, sin 2x, and cos 2x."],
                ["bullet", "5. Solve for 0 <= x < 2pi: (a) tan x = 1  (b) 2 sin^2 x - sin x = 0."],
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
                ["term", "1", "2, 2pi, -2 to 2; 1, pi, -1 to 1; 3, 2pi, -3 to 3."],
                ["term", "2", "Amplitude 4, period 2pi/3, phase shift pi/3 to the right, up 2, range -2 to 6."],
                ["term", "3", "(a) (cos x / sin x)(1 / cos x) = 1 / sin x = csc x. (b) sin^2 x + 2 sin x cos x + cos^2 x = 1 + sin 2x."],
                ["term", "4", "cos x = -4/5, tan x = -3/4, sin 2x = -24/25, cos 2x = 7/25."],
                ["term", "5", "(a) pi/4 and 5pi/4. (b) sin x (2 sin x - 1) = 0: x = 0, pi/6, 5pi/6, pi."]
            ],
            quiz: [
                {
                    question: "What is the period of y = 5 sin 4x?",
                    choices: ["5", "2pi", "pi/2", "8pi"],
                    answer: 2,
                    explanation: "The period is 2pi / B = 2pi / 4 = pi/2. The 5 is the amplitude, which does not affect the period."
                },
                {
                    question: "Which expression is equal to 1 + tan^2 x?",
                    choices: ["csc^2 x", "sec^2 x", "cot^2 x", "1"],
                    answer: 1,
                    explanation: "Divide sin^2 x + cos^2 x = 1 by cos^2 x to get tan^2 x + 1 = sec^2 x."
                },
                {
                    question: "If sin x = 3/5 and cos x = 4/5, what is sin 2x?",
                    choices: ["24/25", "6/5", "7/25", "12/25"],
                    answer: 0,
                    explanation: "sin 2x = 2 sin x cos x = 2(3/5)(4/5) = 24/25. Note that sin 2x is not 2 sin x = 6/5; 7/25 is cos 2x."
                },
                {
                    question: "What are the solutions of 2 sin x - 1 = 0 for 0 <= x < 2pi?",
                    choices: ["pi/6 only", "pi/6 and 11pi/6", "pi/3 and 2pi/3", "pi/6 and 5pi/6"],
                    answer: 3,
                    explanation: "sin x = 1/2 is positive in Quadrants I and II, with reference angle pi/6, so x = pi/6 and x = pi - pi/6 = 5pi/6."
                },
                {
                    question: "What is the amplitude of y = -3 cos x?",
                    choices: ["-3", "3", "2pi", "1/3"],
                    answer: 1,
                    explanation: "Amplitude is |A| = |-3| = 3. The negative sign reflects the graph across the x-axis but does not change its height."
                }
            ]
        }
    ]
};
