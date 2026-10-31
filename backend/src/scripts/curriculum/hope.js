// Health Optimizing Physical Education (HOPE). Format: see index.js.
// Uploads are documents and photos (TraiSki does not take video files).

export default {
    code: "HOPE",
    modules: [
        {
            title: "Health-Related Fitness and the FITT Principle",
            description: "Fitness components, physical activity guidelines, and planning exercise with FITT",
            term: "1st Term",
            handout: {
                objectives: [
                    "distinguish health-related and skill-related fitness components;",
                    "state the recommended amount of physical activity for young people;",
                    "plan an exercise program using the FITT principle and the principles of training."
                ],
                content: [
                    ["h", "1. Components of fitness"],
                    ["table", {
                        widths: [0.5, 0.5],
                        labels: false,
                        rows: [
                            ["Health-related", "Skill-related"],
                            ["Cardiorespiratory endurance", "Agility"],
                            ["Muscular strength", "Balance"],
                            ["Muscular endurance", "Coordination"],
                            ["Flexibility", "Power"],
                            ["Body composition", "Reaction time and speed"]
                        ]
                    }],
                    ["h", "2. How much activity?"],
                    ["p", "The World Health Organization (2020) recommends that children and adolescents aged 5 to 17 do an average of at least 60 minutes a day of moderate-to-vigorous physical activity, mostly aerobic, with vigorous activity and muscle- and bone-strengthening activity at least 3 days a week. They should also limit time spent sitting, especially recreational screen time."],
                    ["h", "3. The FITT principle"],
                    ["term", "Frequency", "How often: for example 3 to 5 days a week."],
                    ["term", "Intensity", "How hard: measured by heart rate or how breathless you are."],
                    ["term", "Time", "How long: for example 30 to 60 minutes a session."],
                    ["term", "Type", "What kind: brisk walking, jogging, dancing, bodyweight exercises."],
                    ["h", "4. Principles of training"],
                    ["p", "Overload: the body must work harder than usual to improve. Progression: increase the load gradually (about 10% a week is a common guide). Specificity: you improve in what you train (running builds running endurance). Reversibility: fitness is lost when training stops."],
                    ["note", "Before starting a new program, answer a readiness questionnaire such as the PAR-Q, and talk to a doctor if you have a health condition."]
                ],
                questions: [
                    "Give three health-related fitness components.",
                    "How many minutes of moderate-to-vigorous activity a day does the WHO recommend for 5 to 17 year olds?",
                    "What does each letter of FITT stand for?",
                    "Which training principle says fitness is lost when you stop training?",
                    "A student jogs 20 minutes three times a week and wants to improve. Give one change that applies progression."
                ],
                answers: [
                    "Any three: cardiorespiratory endurance, muscular strength, muscular endurance, flexibility, body composition.",
                    "An average of at least 60 minutes a day.",
                    "Frequency, Intensity, Time, Type.",
                    "Reversibility.",
                    "Any gradual increase, for example jogging 22 minutes per session, or adding a fourth day."
                ]
            },
            assignments: [
                { title: "Physical Fitness Test Record", rubric: [["All test results recorded with dates", 8], ["Results compared with standards", 6], ["Reflection on strengths and areas to improve", 6]], instructions: "With a partner, do the fitness tests your teacher demonstrated (for example 3-minute step test, push-ups, partial curl-ups, sit-and-reach, and BMI). Record your results in a table, compare them with the standards your teacher gives, and write a reflection on your strengths and what to improve. Add photos of you doing at least two of the tests." },
                { title: "One-Week Physical Activity Log", rubric: [["Complete log for seven days", 8], ["Daily minutes and intensity recorded correctly", 6], ["Comparison with the WHO guideline and reflection", 6]], instructions: "For seven days, record every physical activity you do: type, minutes, and intensity (light, moderate, or vigorous), plus your daily screen time. Total your daily moderate-to-vigorous minutes, compare them with the WHO guideline of an average of 60 minutes a day, and reflect on how you could meet it." }
            ]
        },
        {
            title: "Monitoring Exercise Intensity",
            description: "Heart rate, target heart rate zones, perceived exertion, and the talk test",
            term: "1st Term",
            handout: {
                objectives: [
                    "measure resting and exercise heart rate correctly;",
                    "compute an estimated maximum heart rate and a target heart rate zone;",
                    "use the rating of perceived exertion and the talk test to monitor intensity."
                ],
                content: [
                    ["h", "1. Taking your pulse"],
                    ["p", "Find your pulse at the wrist (radial artery, thumb side) or the side of the neck (carotid artery) with your index and middle fingers, not your thumb. Count the beats for 15 seconds and multiply by 4 to get beats per minute (bpm). Measure your resting heart rate in the morning before getting up."],
                    ["h", "2. Target heart rate zone"],
                    ["p", "A simple estimate of maximum heart rate is 220 minus your age. Moderate-intensity activity is about 64% to 76% of this maximum, and vigorous activity is about 77% to 93%."],
                    ["table", {
                        widths: [0.5, 0.5],
                        labels: true,
                        rows: [
                            ["For a 17-year-old", "Value"],
                            ["Estimated maximum heart rate", "220 - 17 = 203 bpm"],
                            ["Moderate zone (64% to 76%)", "about 130 to 154 bpm"],
                            ["Vigorous zone (77% to 93%)", "about 156 to 189 bpm"]
                        ]
                    }],
                    ["h", "3. Without a heart rate count"],
                    ["term", "Rating of perceived exertion (RPE)", "The Borg scale runs from 6 (no exertion) to 20 (maximal). About 12 to 14 is moderate; 15 and above is hard."],
                    ["term", "Talk test", "During moderate activity you can talk but not sing; during vigorous activity you can say only a few words before pausing for breath."],
                    ["note", "220 minus age is only an estimate; your true maximum can be higher or lower. Stop and rest if you feel dizzy, have chest pain, or cannot catch your breath."]
                ],
                questions: [
                    "You count 18 beats in 15 seconds. What is your heart rate?",
                    "Estimate the maximum heart rate of a 16-year-old.",
                    "Find the moderate zone (64% to 76%) for the 16-year-old in item 2.",
                    "During jogging you can talk but not sing. What intensity is this?",
                    "Why should you not take your pulse with your thumb?"
                ],
                answers: [
                    "72 bpm.",
                    "204 bpm.",
                    "About 131 to 155 bpm (204 x 0.64 = 130.6 and 204 x 0.76 = 155.0).",
                    "Moderate intensity.",
                    "The thumb has its own pulse, which can be mistaken for the one you are measuring."
                ]
            },
            assignments: [
                { title: "Target Heart Rate Computation", rubric: [["Correct maximum heart rate", 4], ["Correct moderate and vigorous zones", 8], ["Resting heart rate measured on three mornings with the average", 8]], instructions: "Measure your resting heart rate on three mornings and find the average. Compute your estimated maximum heart rate and your moderate (64% to 76%) and vigorous (77% to 93%) target zones. Show all computations and present the results in a table." },
                { title: "Heart Rate Response Experiment", rubric: [["Heart rate measured at rest, during three activities, and in recovery", 10], ["Graph of the results", 6], ["Explanation using the target zones", 4]], instructions: "Measure your heart rate at rest, right after three activities of increasing intensity (for example 3 minutes of walking, of brisk walking, and of jogging in place), and at 1, 2, and 3 minutes of recovery after the last one. Record your RPE each time. Graph your heart rate over time and explain which activities reached your moderate and vigorous zones." },
                { title: "Personal Exercise Program", rubric: [["Four-week program using all four FITT parts", 10], ["Intensity set with your target heart rate or RPE", 6], ["Warm-up, cool-down, and safety measures included", 4]], instructions: "Design a four-week exercise program for yourself using the FITT principle and progression. Set the intensity using your own target heart rate zone or RPE, include a warm-up and cool-down in each session, and list safety measures. Present it as a table, week by week." }
            ]
        },
        {
            title: "Dance for Fitness",
            description: "Philippine folk dance, social dance, and dance as physical activity",
            term: "2nd Term",
            handout: {
                objectives: [
                    "describe dance as a form of physical activity that improves fitness;",
                    "identify Philippine folk dances and social dances and their features;",
                    "perform a dance routine with proper warm-up and cool-down."
                ],
                content: [
                    ["h", "1. Dance as physical activity"],
                    ["p", "Dancing to music for 30 minutes or more raises the heart rate into the moderate or vigorous zone, improving cardiorespiratory endurance, coordination, balance, and flexibility. It is also social and enjoyable, which helps people keep active for life."],
                    ["h", "2. Kinds of dance"],
                    ["table", {
                        widths: [0.25, 0.75],
                        labels: true,
                        rows: [
                            ["Kind", "Examples and features"],
                            ["Folk dance", "Tinikling (dancers step between clapping bamboo poles), singkil (Maranao royal dance with crossed bamboo poles and fans), maglalatik (coconut shell halves struck in rhythm), itik-itik (imitates a duck's short, quick steps)"],
                            ["Social and ballroom", "Cha-cha, swing, rumba, tango, waltz: danced with a partner"],
                            ["Street and hip-hop", "Free, energetic movement to modern music"],
                            ["Contemporary", "Expressive movement that often tells a story or idea"]
                        ]
                    }],
                    ["h", "3. Parts of a dance session"],
                    ["term", "Warm-up (5 to 10 minutes)", "Light movement and dynamic stretches to raise body temperature."],
                    ["term", "Main routine", "Learn steps slowly, then put them to the music's counts (usually 8 counts per phrase)."],
                    ["term", "Cool-down (5 to 10 minutes)", "Slow movement and static stretches to bring the heart rate down."],
                    ["note", "Wear comfortable clothes and suitable shoes, drink water, and keep enough space between dancers, especially with bamboo poles."]
                ],
                questions: [
                    "Name two fitness components improved by dancing.",
                    "Which folk dance is performed between clapping bamboo poles and imitates a bird?",
                    "Which folk dance comes from the Maranao and uses fans?",
                    "What is the purpose of a cool-down?",
                    "How many counts are usually in one dance phrase?"
                ],
                answers: [
                    "Any two: cardiorespiratory endurance, coordination, balance, flexibility.",
                    "Tinikling (it imitates the tikling bird).",
                    "Singkil.",
                    "To bring the heart rate down gradually and stretch the muscles.",
                    "Eight."
                ]
            },
            assignments: [
                { title: "Philippine Folk Dance Research", rubric: [["Accurate origin, meaning, and costume", 8], ["Basic steps described with counts", 8], ["Pictures and sources", 4]], instructions: "Research one Philippine folk dance. Describe its region of origin, what it depicts, the costume and props, the music, and at least three basic steps with their counts. Include pictures and cite your sources." },
                { title: "Dance Routine Plan and Heart Rate Log", rubric: [["Routine of at least 32 counts written out", 8], ["Warm-up and cool-down included", 4], ["Heart rate and RPE recorded before, during, and after", 8]], instructions: "Plan a short dance fitness routine (at least four 8-count phrases) to a song of your choice. Write out the steps for each count, include a warm-up and cool-down, then do the routine for at least 15 minutes and record your heart rate and RPE before, in the middle, and after. Submit the plan, the log, and two photos." }
            ]
        },
        {
            title: "Team Sports: Skills, Rules, and Fair Play",
            description: "Basic skills, rules, and sportsmanship in volleyball and basketball",
            term: "2nd Term",
            handout: {
                objectives: [
                    "describe the basic skills of volleyball and basketball;",
                    "explain the basic rules and scoring of each sport;",
                    "practice fair play and sportsmanship."
                ],
                content: [
                    ["h", "1. Volleyball"],
                    ["p", "Two teams of six players are separated by a net. Basic skills are the serve, pass (forearm pass or bump), set (overhead pass), attack (spike), block, and dig."],
                    ["table", {
                        widths: [0.4, 0.6],
                        labels: true,
                        rows: [
                            ["Rule", "Detail"],
                            ["Scoring", "Rally scoring: a point is won on every rally."],
                            ["Sets", "First to 25 points, winning by 2; a deciding fifth set goes to 15."],
                            ["Touches", "At most three touches per side; one player may not touch the ball twice in a row (except after a block)."],
                            ["Rotation", "Players rotate clockwise when their team wins back the serve."]
                        ]
                    }],
                    ["h", "2. Basketball"],
                    ["p", "Two teams of five players. Basic skills are dribbling, passing (chest, bounce, overhead), shooting (set shot, lay-up), rebounding, and defending. Under FIBA rules, a game has four 10-minute quarters and a 24-second shot clock. A shot from beyond the three-point line scores 3, other field goals 2, and free throws 1."],
                    ["h", "3. Fair play"],
                    ["p", "Sportsmanship means respecting teammates, opponents, officials, and the rules: playing honestly, accepting calls, helping a fallen player, and winning or losing with grace."],
                    ["note", "Warm up before playing, and stop when you feel pain. Most sports injuries come from skipping the warm-up or playing through pain."]
                ],
                questions: [
                    "How many players are on court per team in volleyball and in basketball?",
                    "How many points win a regular volleyball set?",
                    "What is rally scoring?",
                    "How long is the shot clock under FIBA rules?",
                    "Give two examples of good sportsmanship."
                ],
                answers: [
                    "Volleyball: 6; basketball: 5.",
                    "25 points, winning by 2.",
                    "A point is scored on every rally, whichever team served.",
                    "24 seconds.",
                    "Any two: accepting the officials' calls, helping a fallen player, shaking hands after the game, playing honestly."
                ]
            },
            assignments: [
                { title: "Skill Drill Practice Log", rubric: [["Five practice sessions recorded", 8], ["Drills described with success counts", 8], ["Photos and reflection on improvement", 4]], instructions: "Choose one sport (volleyball or basketball) and two basic skills. Practice them in five sessions of at least 20 minutes, recording the drill, the number of attempts, and the number of successful ones each time. Add photos of you practicing and reflect on how your skills changed." },
                { title: "Rules and Officiating Quiz Sheet", rubric: [["Twenty accurate questions with answers", 12], ["Covers scoring, violations, and officials' signals", 8]], instructions: "Write twenty quiz questions with answers on the official rules of volleyball or basketball, covering scoring, violations, fouls, and officials' hand signals (include drawings or photos of at least three signals). Use the official FIVB or FIBA rules or a reliable summary as your source." },
                { title: "Sportsmanship Reflection Essay", rubric: [["Clear account of a real experience", 8], ["Thoughtful link to fair play values", 8], ["Organization and grammar", 4]], instructions: "Write a one-page reflection on a game you played or watched where sportsmanship (good or bad) made a difference. Describe what happened, explain which fair play values were shown or broken, and what you would do in the same situation." }
            ]
        },
        {
            title: "Preventing and Managing Sports Injuries",
            description: "Common injuries, RICE, heat illness, and emergency response",
            term: "3rd Term",
            handout: {
                objectives: [
                    "identify common sports injuries and their causes;",
                    "apply first aid for minor injuries using RICE;",
                    "recognize heat illness and know when to call for emergency help."
                ],
                content: [
                    ["h", "1. Common injuries"],
                    ["table", {
                        widths: [0.22, 0.78],
                        labels: true,
                        rows: [
                            ["Injury", "What it is"],
                            ["Sprain", "A stretched or torn ligament (joins bone to bone), often in the ankle."],
                            ["Strain", "A stretched or torn muscle or tendon (joins muscle to bone)."],
                            ["Contusion", "A bruise from a blow."],
                            ["Cramp", "A sudden, painful tightening of a muscle."],
                            ["Fracture", "A broken bone; needs medical care."]
                        ]
                    }],
                    ["h", "2. First aid with RICE"],
                    ["term", "Rest", "Stop the activity and avoid putting weight on the injured part."],
                    ["term", "Ice", "Apply a cold pack wrapped in cloth for 15 to 20 minutes every 2 to 3 hours during the first day or two. Never put ice directly on skin."],
                    ["term", "Compression", "Wrap with an elastic bandage, firm but not tight; loosen it if there is numbness or tingling."],
                    ["term", "Elevation", "Raise the injured part above heart level to reduce swelling."],
                    ["h", "3. Heat illness"],
                    ["p", "Heat exhaustion: heavy sweating, weakness, dizziness, nausea. Move to shade, loosen clothing, cool the body, and sip water. Heat stroke: very high body temperature, confusion, and hot skin that may stop sweating. It is a medical emergency: call 911, cool the person immediately, and do not give drinks if they are confused or unconscious."],
                    ["h", "4. Prevention"],
                    ["p", "Warm up and cool down, use proper technique and equipment, increase training gradually, drink water before, during, and after activity, and avoid hard exercise in the hottest part of the day."],
                    ["note", "Get medical help for severe pain, a deformed limb, inability to bear weight, a head injury, or any injury that does not improve. The national emergency number in the Philippines is 911."]
                ],
                questions: [
                    "What is the difference between a sprain and a strain?",
                    "What does RICE stand for?",
                    "Why should ice not be placed directly on the skin?",
                    "Give two signs of heat stroke.",
                    "What number do you call for emergencies in the Philippines?"
                ],
                answers: [
                    "A sprain injures a ligament; a strain injures a muscle or tendon.",
                    "Rest, Ice, Compression, Elevation.",
                    "It can damage the skin (cold burn or frostbite).",
                    "Any two: very high body temperature, confusion, hot skin that may stop sweating, fainting.",
                    "911."
                ]
            },
            assignments: [
                { title: "Sports Injury Prevention Infographic", rubric: [["Five common injuries correctly described", 8], ["Prevention tips for each", 8], ["Clear design and sources", 4]], instructions: "Make a one-page infographic on five common sports injuries: what each is, how it happens, and how to prevent it. Cite at least two reliable sources (for example the Department of Health or a medical organization)." },
                { title: "First Aid Demonstration Photo Guide", rubric: [["All four RICE steps shown correctly", 12], ["Clear captions with timing and cautions", 6], ["Photo quality", 2]], instructions: "With a partner acting as the injured player, demonstrate the RICE method for a sprained ankle. Take a photo of each step and write a caption explaining what to do, for how long, and what to watch out for. Submit as a document or slides." },
                { title: "Emergency Action Plan for a School Event", rubric: [["Roles and steps for an emergency", 8], ["Location of first aid kit, water, and nearest hospital", 6], ["Plan for heat illness", 6]], instructions: "Write an emergency action plan for your class's sports activity: who does what if someone is injured, where the first aid kit and water are, how to call for help (911 and the school clinic), the nearest hospital and route, and what to do for heat exhaustion and heat stroke." }
            ]
        },
        {
            title: "Recreation and Lifelong Physical Activity",
            description: "Indoor and outdoor recreation, active lifestyle, and responsible use of the outdoors",
            term: "3rd Term",
            handout: {
                objectives: [
                    "classify recreational activities and describe their benefits;",
                    "plan a safe and responsible outdoor recreational activity;",
                    "set goals for a physically active lifestyle after senior high school."
                ],
                content: [
                    ["h", "1. What is recreation?"],
                    ["p", "Recreation is any activity done for enjoyment and renewal during free time. Active recreation builds fitness while relaxing the mind, and it is easier to keep up than exercise we do not enjoy."],
                    ["table", {
                        widths: [0.25, 0.75],
                        labels: true,
                        rows: [
                            ["Kind", "Examples"],
                            ["Indoor", "Table tennis, badminton, dance, board games"],
                            ["Outdoor", "Hiking, cycling, swimming, camping"],
                            ["Aquatic", "Swimming, kayaking, snorkeling"],
                            ["Community", "Fun runs, barangay sports leagues, tree planting"]
                        ]
                    }],
                    ["h", "2. Planning an outdoor activity"],
                    ["bullet", "Check the weather and any advisories from PAGASA and local authorities."],
                    ["bullet", "Tell someone where you are going and when you will return; never go alone."],
                    ["bullet", "Bring water, food, a first aid kit, sun protection, and a charged phone."],
                    ["bullet", "Know your limits and the activity's risks; get proper training for activities such as swimming in open water."],
                    ["h", "3. Leave No Trace"],
                    ["p", "Respect nature: plan ahead, stay on trails, carry out all your trash, leave plants, animals, and rocks where they are, keep noise down, and respect local communities and their rules."],
                    ["h", "4. Active for life"],
                    ["p", "Choose activities you enjoy, can afford, and can do with friends or family. Fitting short bouts of activity into the day (walking or cycling instead of riding, taking stairs) also counts toward your daily total."],
                    ["note", "Physical activity also benefits mental health: it reduces stress and improves mood and sleep."]
                ],
                questions: [
                    "What is recreation?",
                    "Give one example each of indoor and outdoor recreation.",
                    "List three items to bring on an outdoor activity.",
                    "What does Leave No Trace ask you to do with your trash?",
                    "Give one way to fit more activity into your daily routine."
                ],
                answers: [
                    "Any activity done for enjoyment and renewal during free time.",
                    "Any reasonable pair, for example table tennis (indoor) and hiking (outdoor).",
                    "Any three: water, food, a first aid kit, sun protection, a charged phone.",
                    "Carry all of it out with you.",
                    "Any reasonable answer, such as walking or cycling instead of riding, or taking the stairs."
                ]
            },
            assignments: [
                { title: "Outdoor Recreation Plan", rubric: [["Complete plan: place, schedule, participants, and activities", 8], ["Safety measures and checklist", 8], ["Leave No Trace practices", 4]], instructions: "Plan a half-day outdoor recreational activity for your family or barangay friends (for example a hike, a bike ride, or a beach clean-up with swimming). Include the place, schedule, activities, a packing checklist, safety measures, and how you will follow Leave No Trace. You do not need to carry it out." },
                { title: "Recreational Activity Participation Report", rubric: [["Evidence of participation (photos) in at least two sessions", 8], ["Description and heart rate or RPE data", 6], ["Reflection on benefits", 6]], instructions: "Take part in a recreational activity of your choice at least twice this term (for example badminton, a fun run, cycling, or swimming with supervision). Submit photos, describe what you did, record your heart rate or RPE, and reflect on its physical, mental, and social benefits." },
                { title: "Lifelong Fitness Goal Plan", rubric: [["Three SMART fitness goals", 9], ["Realistic weekly plan after senior high", 7], ["Identified barriers and solutions", 4]], instructions: "Write three SMART goals (Specific, Measurable, Achievable, Relevant, Time-bound) for staying active after senior high school, a realistic weekly activity plan, and two barriers you expect (such as time or money) with how you will overcome them." }
            ]
        }
    ]
};
