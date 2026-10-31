// General Physics 1 (GENPHYS1): measurement and vectors, kinematics,
// Newton's laws, energy, and momentum. g = 9.8 m/s^2 throughout.
// Format: see index.js.

export default {
    code: "GENPHYS1",
    modules: [
        {
            title: "Units, Measurement, and Vectors",
            description: "SI units, unit conversion, and adding vectors by components",
            term: "1st Term",
            handout: {
                objectives: [
                    "use SI base units and convert units with conversion factors;",
                    "distinguish scalar and vector quantities;",
                    "resolve vectors into components and add them to find a resultant."
                ],
                content: [
                    ["h", "1. SI units and conversions"],
                    ["p", "Physics uses SI base units: meter (m) for length, kilogram (kg) for mass, second (s) for time, ampere (A), kelvin (K), mole (mol), and candela (cd). Convert units by multiplying by factors equal to 1."],
                    ["p", "Example: 72 km/h x (1000 m / 1 km) x (1 h / 3600 s) = 20 m/s."],
                    ["h", "2. Scalars and vectors"],
                    ["term", "Scalar", "Magnitude only: distance, speed, mass, time, energy."],
                    ["term", "Vector", "Magnitude and direction: displacement, velocity, acceleration, force, momentum."],
                    ["h", "3. Components"],
                    ["p", "A vector A at angle theta from the +x axis has components Ax = A cos theta and Ay = A sin theta. Example: 10 m at 30 degrees gives Ax = 10 cos 30 = 8.66 m and Ay = 10 sin 30 = 5.00 m."],
                    ["h", "4. Adding vectors"],
                    ["p", "Add the x-components and the y-components separately: Rx = Ax + Bx, Ry = Ay + By. The magnitude is R = square root of (Rx^2 + Ry^2), and the direction is theta = tan^-1 (Ry / Rx)."],
                    ["p", "Example: walk 3 m east, then 4 m north. R = square root of (9 + 16) = 5 m, at tan^-1 (4/3) = 53.1 degrees north of east. The distance walked is 7 m, but the displacement is 5 m."],
                    ["note", "Check that your calculator is in degree mode before using sin, cos, and tan with angles in degrees."]
                ],
                questions: [
                    "Convert 90 km/h to m/s.",
                    "Is velocity a scalar or a vector? Explain.",
                    "Find the components of a 20 N force at 60 degrees above the +x axis.",
                    "A jeepney goes 6 km east then 8 km north. Find the magnitude of its displacement.",
                    "What is the difference between distance and displacement in item 4?"
                ],
                answers: [
                    "25 m/s.",
                    "A vector: it has a magnitude (speed) and a direction.",
                    "Fx = 20 cos 60 = 10 N; Fy = 20 sin 60 = 17.3 N.",
                    "10 km (square root of 36 + 64).",
                    "The distance traveled is 14 km; the displacement is 10 km in a straight line from start to finish."
                ]
            },
            assignments: [
                { title: "Unit Conversion Problem Set", rubric: [["Ten conversions correct with factors shown", 15], ["Correct units and significant figures", 5]], instructions: "Do ten unit conversions using factor-label (conversion factor) method, for example km/h to m/s, minutes to seconds, cm^2 to m^2, and grams to kilograms. Use real situations such as a jeepney's speed, the area of your room, or the mass of a sack of rice. Show every factor." },
                { title: "Vector Treasure Map", rubric: [["At least five displacement vectors drawn to scale", 8], ["Correct components and resultant by calculation", 10], ["Comparison of the drawn and calculated resultants", 7]], instructions: "Make a treasure map around your house or school with at least five steps (for example 12 m north, 8 m at 30 degrees east of north). Draw it to scale on graphing paper, measure the resultant from start to treasure, then calculate the resultant using components. Compare the two answers and explain any difference." }
            ]
        },
        {
            title: "Motion in One Dimension",
            description: "Displacement, velocity, acceleration, and free fall",
            term: "1st Term",
            handout: {
                objectives: [
                    "distinguish speed and velocity, and average and instantaneous values;",
                    "solve problems with the equations of uniformly accelerated motion;",
                    "describe free fall and interpret position-time and velocity-time graphs."
                ],
                content: [
                    ["h", "1. Describing motion"],
                    ["p", "Average velocity = displacement / time. Average speed = distance / time. Acceleration = change in velocity / time, in m/s^2. An object slowing down has acceleration opposite to its velocity."],
                    ["h", "2. Equations of uniformly accelerated motion"],
                    ["table", {
                        widths: [0.4, 0.6],
                        labels: false,
                        rows: [
                            ["Equation", "Use when you do not know"],
                            ["v = v0 + at", "displacement x"],
                            ["x = v0 t + (1/2) a t^2", "final velocity v"],
                            ["v^2 = v0^2 + 2ax", "time t"],
                            ["x = ((v0 + v) / 2) t", "acceleration a"]
                        ]
                    }],
                    ["p", "Example: a car starts from rest and accelerates at 2.0 m/s^2 for 5.0 s. v = 0 + (2.0)(5.0) = 10 m/s, and x = (1/2)(2.0)(5.0)^2 = 25 m."],
                    ["h", "3. Free fall"],
                    ["p", "Without air resistance, all objects near Earth fall with the same acceleration, g = 9.8 m/s^2 downward. A stone dropped from rest falls for 2.0 s: v = (9.8)(2.0) = 19.6 m/s, and the distance fallen is (1/2)(9.8)(2.0)^2 = 19.6 m."],
                    ["h", "4. Motion graphs"],
                    ["term", "Position-time graph", "The slope is the velocity. A straight line means constant velocity; a curve means acceleration."],
                    ["term", "Velocity-time graph", "The slope is the acceleration, and the area under the line is the displacement."],
                    ["note", "Choose a positive direction at the start and keep signs consistent. If up is positive, then g = -9.8 m/s^2."]
                ],
                questions: [
                    "A runner covers 400 m around a track and ends where she started in 80 s. Find her average speed and average velocity.",
                    "A bus slows from 20 m/s to 5 m/s in 5.0 s. Find its acceleration.",
                    "A ball is dropped from rest. How fast is it moving after 3.0 s?",
                    "On a velocity-time graph, what does the area under the line represent?",
                    "A car at 15 m/s brakes at -3.0 m/s^2. How far does it travel before stopping?"
                ],
                answers: [
                    "Average speed 5.0 m/s; average velocity 0 m/s (zero displacement).",
                    "-3.0 m/s^2.",
                    "29.4 m/s.",
                    "The displacement.",
                    "37.5 m (0 = 15^2 + 2(-3.0)x, so x = 225 / 6.0)."
                ]
            },
            assignments: [
                { title: "Kinematics Problem Set", rubric: [["Correct equation chosen and given values listed", 8], ["Correct answers with units for ten problems", 12], ["Clear diagrams and sign conventions", 5]], instructions: "Solve ten problems on uniformly accelerated motion, including at least three free-fall problems. Base them on real situations (a jeepney leaving a stop, a tricycle braking, a coconut falling from a tree). For each, draw a sketch, list the givens with signs, choose an equation, and solve with units." },
                { title: "Reaction Time Experiment", rubric: [["At least ten trials recorded", 6], ["Correct reaction time computed from each fall distance", 10], ["Average, comparison, and explanation", 4]], instructions: "Have a partner drop a 30 cm ruler between your fingers without warning and record how far it falls before you catch it. Do at least ten trials. Use d = (1/2) g t^2 to compute your reaction time for each trial, find the average, and explain how reaction time affects stopping distance when driving." },
                { title: "Motion Graph Story", rubric: [["Accurate position-time graph", 7], ["Matching velocity-time graph", 7], ["Story matches both graphs", 6]], instructions: "Write a short story of a trip with at least four parts (for example walking to the corner, waiting, riding a jeepney, walking to school). Draw the matching position-time and velocity-time graphs with labeled axes and units, and mark each part of the story on the graphs." }
            ]
        },
        {
            title: "Projectile Motion",
            description: "Horizontal and angled launches",
            term: "2nd Term",
            handout: {
                objectives: [
                    "explain why the horizontal and vertical motions of a projectile are independent;",
                    "solve problems on horizontally launched projectiles;",
                    "find the time of flight, maximum height, and range of a projectile launched at an angle."
                ],
                content: [
                    ["h", "1. Two independent motions"],
                    ["p", "A projectile moves under gravity alone (air resistance ignored). Horizontally, it keeps a constant velocity (no horizontal force). Vertically, it accelerates downward at 9.8 m/s^2. Time links the two motions."],
                    ["h", "2. Horizontal launch"],
                    ["p", "A ball rolls off a 20 m cliff at 5.0 m/s. Vertically: 20 = (1/2)(9.8) t^2, so t = 2.02 s. Horizontally: range = (5.0)(2.02) = 10.1 m from the base of the cliff."],
                    ["h", "3. Launch at an angle"],
                    ["p", "Split the launch velocity: vx = v cos theta and vy = v sin theta. For v = 20 m/s at 30 degrees: vx = 17.3 m/s and vy = 10.0 m/s."],
                    ["table", {
                        widths: [0.3, 0.35, 0.35],
                        labels: true,
                        rows: [
                            ["Quantity", "Formula (level ground)", "For 20 m/s at 30 degrees"],
                            ["Time of flight", "t = 2 vy / g", "2.04 s"],
                            ["Maximum height", "H = vy^2 / (2g)", "5.10 m"],
                            ["Range", "R = v^2 sin (2 theta) / g", "35.3 m"]
                        ]
                    }],
                    ["p", "On level ground, a 45 degree launch gives the maximum range, and complementary angles (such as 30 and 60 degrees) give the same range."],
                    ["note", "At the top of its path a projectile still moves horizontally: its vertical velocity is zero, but its horizontal velocity is not."]
                ],
                questions: [
                    "Why does a projectile's horizontal velocity stay constant?",
                    "A stone is thrown horizontally at 8.0 m/s from a 45 m tall building. How long is it in the air?",
                    "How far from the building does the stone in item 2 land?",
                    "Which launch angle gives the greatest range on level ground?",
                    "A ball is kicked at 15 m/s at 60 degrees. Find its horizontal and vertical velocity components."
                ],
                answers: [
                    "No horizontal force acts on it when air resistance is ignored.",
                    "3.0 s (45 = 4.9 t^2, so t^2 = 9.18).",
                    "About 24 m (8.0 x 3.03).",
                    "45 degrees.",
                    "vx = 7.5 m/s; vy = 13.0 m/s."
                ]
            },
            assignments: [
                { title: "Projectile Motion Problem Set", rubric: [["Correct components and time of flight", 8], ["Correct heights and ranges for ten problems", 12], ["Sketches and units", 5]], instructions: "Solve ten projectile problems: four horizontal launches and six angled launches on level ground. Use sports or everyday settings (a volleyball serve, a basketball shot, water from a hose). For each, sketch the path, resolve the velocity into components, and find the time of flight, maximum height (where it applies), and range." },
                { title: "Paper Ball Launch Investigation", rubric: [["Range measured at five angles, three trials each", 8], ["Table and graph of range against angle", 7], ["Conclusion compared with the 45 degree prediction", 5]], instructions: "Make a simple launcher (a ruler catapult or rubber band launcher) and launch a paper ball at five angles: 15, 30, 45, 60, and 75 degrees, three trials each. Measure the range, average the trials, graph range against angle, and compare the results with the prediction that 45 degrees gives the farthest range. Explain any differences." }
            ]
        },
        {
            title: "Newton's Laws of Motion",
            description: "Inertia, F = ma, action-reaction, weight, and friction",
            term: "2nd Term",
            handout: {
                objectives: [
                    "state and apply Newton's three laws of motion;",
                    "draw free-body diagrams;",
                    "solve problems involving weight, normal force, friction, and net force."
                ],
                content: [
                    ["h", "1. Newton's three laws"],
                    ["term", "First law (inertia)", "An object stays at rest or moves at constant velocity unless a net force acts on it. Passengers lurch forward when a jeepney stops suddenly."],
                    ["term", "Second law", "Net force = mass x acceleration (F = ma). One newton (N) is the force that gives 1 kg an acceleration of 1 m/s^2."],
                    ["term", "Third law", "When object A pushes on object B, B pushes back on A with an equal and opposite force. The two forces act on different objects, so they do not cancel."],
                    ["h", "2. Common forces"],
                    ["table", {
                        widths: [0.25, 0.75],
                        labels: true,
                        rows: [
                            ["Force", "Description"],
                            ["Weight (W)", "W = mg, pulling down. A 50 kg student weighs (50)(9.8) = 490 N."],
                            ["Normal force (N)", "A surface pushing perpendicular to itself. On a level floor with no other vertical forces, N = W."],
                            ["Friction (f)", "Opposes sliding: f = (coefficient of friction) x N."],
                            ["Tension (T)", "The pull of a rope or cable."]
                        ]
                    }],
                    ["h", "3. Free-body diagrams"],
                    ["p", "Draw the object as a dot and every force on it as an arrow pointing in its direction. Then add the forces along each axis to find the net force."],
                    ["h", "4. Worked example"],
                    ["p", "A 10 kg box on a level floor is pushed with 40 N. The coefficient of kinetic friction is 0.20. Weight = 98 N, so N = 98 N and friction = (0.20)(98) = 19.6 N. Net force = 40 - 19.6 = 20.4 N, so a = 20.4 / 10 = 2.04 m/s^2."],
                    ["note", "Mass (kg) is the amount of matter and is the same everywhere; weight (N) is a force and changes with gravity."]
                ],
                questions: [
                    "Which law explains why you need a seatbelt?",
                    "Find the net force needed to accelerate a 1200 kg car at 2.5 m/s^2.",
                    "What is the weight of a 60 kg person on Earth?",
                    "A horse pulls a cart and the cart pulls back equally. Why can the cart still move?",
                    "A 5.0 kg crate is pulled with 30 N; friction is 10 N. Find its acceleration."
                ],
                answers: [
                    "The first law (inertia): your body keeps moving when the vehicle stops.",
                    "3000 N.",
                    "588 N.",
                    "The two forces act on different objects. The cart moves because the net force on the cart (the horse's pull minus friction) is not zero.",
                    "4.0 m/s^2 (net force 20 N / 5.0 kg)."
                ]
            },
            assignments: [
                { title: "Free-Body Diagram Practice", rubric: [["Eight correct free-body diagrams", 12], ["Correct net force and acceleration for each", 8]], instructions: "Draw free-body diagrams for eight situations, for example a book at rest on a table, a box pushed across a floor with friction, a person in an elevator speeding up, a hanging lamp, and a car braking. Label every force, then write the net force and the acceleration where values are given." },
                { title: "Newton's Laws Photo Essay", rubric: [["Two correct examples of each law", 12], ["Clear explanation for each photo", 9], ["Original photos and neat layout", 4]], instructions: "Take six original photos around your home or community, two for each of Newton's laws (for example a parked tricycle, pushing a cart, a rower pushing water). Under each, explain which law it shows and how, naming the forces involved." },
                { title: "Friction Investigation", rubric: [["Force measured on three surfaces", 8], ["Coefficient of friction calculated for each", 8], ["Conclusion and sources of error", 4]], instructions: "Use a rubber band or spring scale to pull a shoe or block at steady speed across three different surfaces (tile, wood, cloth). Measure the pulling force and the weight, calculate the coefficient of kinetic friction for each surface, and explain which surface gives the most friction and why." }
            ]
        },
        {
            title: "Work, Energy, and Power",
            description: "Work, kinetic and potential energy, conservation of energy, and power",
            term: "3rd Term",
            handout: {
                objectives: [
                    "calculate the work done by a force;",
                    "compute kinetic and gravitational potential energy and apply the work-energy theorem;",
                    "apply conservation of mechanical energy and calculate power."
                ],
                content: [
                    ["h", "1. Work"],
                    ["p", "Work W = F d cos theta, where theta is the angle between the force and the displacement. It is measured in joules (1 J = 1 N m). Pushing a cart with 50 N for 4.0 m in the direction of motion does W = (50)(4.0) = 200 J. Carrying a bag while walking on level ground does no work on the bag, because the force (up) is perpendicular to the motion."],
                    ["h", "2. Energy"],
                    ["term", "Kinetic energy", "KE = (1/2) m v^2. A 2.0 kg ball at 3.0 m/s has KE = 9.0 J."],
                    ["term", "Gravitational potential energy", "PE = mgh. The same ball 5.0 m above the ground has PE = (2.0)(9.8)(5.0) = 98 J."],
                    ["term", "Work-energy theorem", "The net work on an object equals its change in kinetic energy."],
                    ["h", "3. Conservation of mechanical energy"],
                    ["p", "Without friction, KE + PE stays constant. If the 2.0 kg ball is dropped from 5.0 m, all 98 J of PE becomes KE just before it lands: (1/2)(2.0)v^2 = 98, so v = 9.9 m/s."],
                    ["h", "4. Power"],
                    ["p", "Power is the rate of doing work: P = W / t, in watts (1 W = 1 J/s). Doing 200 J of work in 4.0 s is 50 W. Electric bills charge in kilowatt-hours: 1 kWh = 3.6 x 10^6 J."],
                    ["note", "Friction changes mechanical energy into thermal energy; the total energy is still conserved."]
                ],
                questions: [
                    "How much work is done lifting a 10 kg sack of rice 1.5 m straight up at constant speed?",
                    "Find the kinetic energy of a 1000 kg car moving at 20 m/s.",
                    "A 0.50 kg coconut falls from a 10 m tree. Find its speed just before it hits the ground (ignore air resistance).",
                    "A student does 1500 J of work climbing stairs in 10 s. What is the power?",
                    "Why is no work done on a bag carried horizontally at constant speed?"
                ],
                answers: [
                    "147 J (98 N x 1.5 m).",
                    "2.0 x 10^5 J.",
                    "14 m/s (v = square root of 2 x 9.8 x 10).",
                    "150 W.",
                    "The upward force is perpendicular to the horizontal motion, so cos 90 degrees = 0."
                ]
            },
            assignments: [
                { title: "Work and Energy Problem Set", rubric: [["Correct work calculations", 7], ["Correct kinetic and potential energy calculations", 7], ["Correct use of conservation of energy for ten problems in all", 6]], instructions: "Solve ten problems: three on work (including one at an angle), four on kinetic and potential energy, and three on conservation of mechanical energy (a falling object, a pendulum, a slide). Show formulas, substitution, and units." },
                { title: "Personal Power Experiment", rubric: [["Mass, height, and time measured for three trials", 8], ["Correct work and power calculations", 8], ["Comparison and explanation", 4]], instructions: "Measure the height of a flight of stairs (number of steps x height of one step). Time yourself walking and running up it, three trials each. Using your mass, calculate the work done against gravity and your power in watts for each trial. Compare the walking and running results and explain why the work is the same but the power is not." },
                { title: "Household Energy Audit", rubric: [["At least six appliances with power ratings and hours of use", 6], ["Correct kWh and monthly cost calculations", 10], ["Three practical energy-saving recommendations", 4]], instructions: "List at least six appliances at home with their power rating in watts (from the label) and estimated hours of use per day. Calculate each one's energy use in kWh per month (30 days) and its cost using the rate on your family's latest electric bill. Recommend three ways to save energy based on your results." }
            ]
        },
        {
            title: "Momentum, Impulse, and Collisions",
            description: "Momentum, impulse, conservation of momentum, and types of collisions",
            term: "3rd Term",
            handout: {
                objectives: [
                    "calculate momentum and impulse;",
                    "relate impulse to the change in momentum and explain safety devices;",
                    "apply conservation of momentum to collisions."
                ],
                content: [
                    ["h", "1. Momentum"],
                    ["p", "Momentum p = mv, a vector measured in kg m/s. A 1000 kg car at 20 m/s has p = 20 000 kg m/s; a 0.15 kg ball at 20 m/s has p = 3.0 kg m/s."],
                    ["h", "2. Impulse"],
                    ["p", "Impulse J = F x (change in time) = change in momentum. A 0.15 kg ball moving at 20 m/s is caught and stopped in 0.10 s: change in momentum = 3.0 kg m/s, so the average force = 3.0 / 0.10 = 30 N. Stopping it over a longer time lowers the force."],
                    ["p", "This is why airbags, helmets, and bending your knees when you land all work: they make the stopping time longer, so the force is smaller for the same change in momentum."],
                    ["h", "3. Conservation of momentum"],
                    ["p", "When no outside net force acts, the total momentum before a collision equals the total momentum after: m1 v1 + m2 v2 = m1 v1' + m2 v2'."],
                    ["h", "4. Types of collisions"],
                    ["table", {
                        widths: [0.3, 0.7],
                        labels: true,
                        rows: [
                            ["Type", "What is conserved"],
                            ["Elastic", "Momentum and kinetic energy (billiard balls, nearly)."],
                            ["Inelastic", "Momentum only; some kinetic energy becomes heat, sound, or deformation."],
                            ["Perfectly inelastic", "Momentum only; the objects stick together."]
                        ]
                    }],
                    ["p", "Example: a 1000 kg car at 20 m/s hits a stopped 1500 kg car and they lock together. (1000)(20) = (2500) v, so v = 8.0 m/s."],
                    ["note", "Momentum is conserved in every collision when no outside net force acts; kinetic energy is conserved only in elastic ones."]
                ],
                questions: [
                    "Find the momentum of a 60 kg runner moving at 5.0 m/s.",
                    "A 0.5 kg ball's velocity changes from 0 to 10 m/s. What impulse acted on it?",
                    "Why does an airbag reduce injuries?",
                    "A 50 kg skater at rest pushes a 30 kg skater, who moves off at 2.0 m/s. What is the first skater's velocity?",
                    "In which type of collision do the objects stick together?"
                ],
                answers: [
                    "300 kg m/s.",
                    "5.0 kg m/s (or 5.0 N s).",
                    "It makes the stopping time longer, so the force for the same change in momentum is smaller.",
                    "1.2 m/s in the opposite direction (0 = (30)(2.0) + 50v, so v = -1.2 m/s).",
                    "A perfectly inelastic collision."
                ]
            },
            assignments: [
                { title: "Momentum and Impulse Problem Set", rubric: [["Correct momentum and impulse answers", 8], ["Correct conservation of momentum answers", 8], ["Directions and units shown for ten problems", 4]], instructions: "Solve ten problems: three on momentum, three on impulse and average force, and four on collisions using conservation of momentum (at least one elastic, one perfectly inelastic, and one explosion or recoil). Use real settings such as vehicles, sports, and games." },
                { title: "Egg Drop Challenge Report", rubric: [["Device built and tested with results recorded", 8], ["Explanation using impulse and stopping time", 8], ["Photos and suggested improvements", 4]], instructions: "Design and build a device from recycled materials that protects a raw egg dropped from at least 2 m (with adult supervision, outdoors). Test it, record what happened, and explain your design using impulse: why a longer stopping time reduces the force on the egg. Submit photos and a one-page report with improvements you would make." }
            ]
        }
    ]
};
