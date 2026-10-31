// Entrepreneurship (ENTREP). Format: see index.js. Prices and costs in the
// examples are hypothetical.

export default {
    code: "ENTREP",
    modules: [
        {
            title: "The Entrepreneurial Mind",
            description: "Entrepreneurs, their role in the economy, and personal entrepreneurial competencies",
            term: "1st Term",
            handout: {
                objectives: [
                    "explain who entrepreneurs are and how they help the economy;",
                    "describe the personal entrepreneurial competencies (PECs);",
                    "assess your own entrepreneurial strengths and areas to develop."
                ],
                content: [
                    ["h", "1. Entrepreneurs and entrepreneurship"],
                    ["p", "An entrepreneur is a person who sees an opportunity, organizes resources, and takes the risk of starting a business to earn a profit while meeting people's needs. Entrepreneurship creates jobs, brings new products and services, and helps communities grow. Most businesses in the Philippines are micro, small, and medium enterprises (MSMEs)."],
                    ["h", "2. Personal entrepreneurial competencies (PECs)"],
                    ["table", {
                        widths: [0.32, 0.68],
                        labels: true,
                        rows: [
                            ["Competency", "What it looks like"],
                            ["Opportunity seeking", "Sees needs and problems as chances to start something."],
                            ["Persistence", "Keeps trying after setbacks."],
                            ["Commitment to work", "Does what is needed to finish a job on time."],
                            ["Calculated risk taking", "Takes risks after weighing costs and benefits."],
                            ["Demand for quality and efficiency", "Looks for ways to do things better, faster, or cheaper."],
                            ["Goal setting", "Sets clear, measurable targets."],
                            ["Information seeking", "Asks customers, experts, and competitors."],
                            ["Systematic planning and monitoring", "Breaks goals into steps and checks progress."],
                            ["Persuasion and networking", "Convinces others and builds helpful contacts."],
                            ["Self-confidence", "Believes in own ability to succeed."]
                        ]
                    }],
                    ["h", "3. Entrepreneur, employee, or both?"],
                    ["p", "An employee works for a salary and the employer bears the business risk. An entrepreneur owns the business and its risks and rewards. Intrapreneurs are employees who act like entrepreneurs inside a company, starting new products or projects."],
                    ["note", "Entrepreneurial competencies can be learned and practiced; no one is simply born with all of them."]
                ],
                questions: [
                    "Define an entrepreneur in your own words.",
                    "Give two ways entrepreneurs help the economy.",
                    "Which PEC is shown by someone who asks customers what they want before making a product?",
                    "What is the difference between calculated risk taking and gambling?",
                    "What is an intrapreneur?"
                ],
                answers: [
                    "A person who sees an opportunity, organizes resources, and takes the risk of starting a business for profit while meeting needs.",
                    "Any two: creating jobs, offering new products and services, helping communities grow, paying taxes.",
                    "Information seeking.",
                    "A calculated risk is taken after weighing costs and benefits; gambling depends on chance without planning.",
                    "An employee who acts like an entrepreneur inside a company."
                ]
            },
            assignments: [
                { title: "PECs Self-Assessment", rubric: [["Honest rating of all ten PECs", 8], ["Examples from your own experience", 8], ["Action plan for two weaker PECs", 4]], instructions: "Rate yourself from 1 (weak) to 5 (strong) on each of the ten personal entrepreneurial competencies. For each rating, give one example from your own life. Then choose your two weakest PECs and write an action plan with specific steps to develop them this term." },
                { title: "Local Entrepreneur Interview", rubric: [["Interview with at least eight questions and answers", 8], ["PECs identified with evidence from the interview", 8], ["Reflection on lessons learned", 4]], instructions: "Interview the owner of a small business in your community (a sari-sari store, carinderia, repair shop, or online seller), with their permission. Ask at least eight questions about how they started, problems they faced, and how they solved them. Write up the interview, identify at least three PECs the owner shows, and reflect on what you learned. Do not include private information they do not want shared." }
            ]
        },
        {
            title: "Recognizing and Screening Opportunities",
            description: "Sources of business ideas, needs and wants, and SWOT analysis",
            term: "1st Term",
            handout: {
                objectives: [
                    "identify sources of business opportunities;",
                    "distinguish needs from wants and find unmet needs in your community;",
                    "screen business ideas using a SWOT analysis."
                ],
                content: [
                    ["h", "1. Where business ideas come from"],
                    ["bullet", "Problems and complaints: long lines, hard-to-find services, waste."],
                    ["bullet", "Changes in the environment: new roads, a new school, new technology, new laws."],
                    ["bullet", "Trends: health and fitness, online shopping, eco-friendly products."],
                    ["bullet", "Your own skills, hobbies, and local resources (crops, crafts, tourist spots)."],
                    ["h", "2. Needs and wants"],
                    ["p", "Needs are things people must have to live (food, water, shelter, health care). Wants are things people desire but can live without (branded clothes, gadgets). A good business idea meets a real need or a strong want of enough people who are able and willing to pay."],
                    ["h", "3. Screening ideas with SWOT"],
                    ["table", {
                        widths: [0.25, 0.75],
                        labels: true,
                        rows: [
                            ["Part", "Questions to ask"],
                            ["Strengths (internal)", "What do we do well? What skills and resources do we have?"],
                            ["Weaknesses (internal)", "What do we lack? Where are we weaker than competitors?"],
                            ["Opportunities (external)", "What trends, gaps, or changes can we use?"],
                            ["Threats (external)", "What competitors, costs, or rules could hurt us?"]
                        ]
                    }],
                    ["p", "Example: a student plans to sell healthy snacks near the school. Strength: knows healthy recipes. Weakness: little capital. Opportunity: parents want healthier snacks for their children. Threat: an established canteen nearby."],
                    ["note", "Strengths and weaknesses are inside the business; opportunities and threats come from outside."]
                ],
                questions: [
                    "Give two sources of business opportunities.",
                    "Is a smartphone a need or a want? Explain.",
                    "What does SWOT stand for?",
                    "Which parts of SWOT are internal?",
                    "A new mall opens near your planned store. Is this an opportunity or a threat? Explain."
                ],
                answers: [
                    "Any two: problems and complaints, changes in the environment, trends, your own skills and local resources.",
                    "Usually a want; for some people (such as online workers) it may be close to a need.",
                    "Strengths, Weaknesses, Opportunities, Threats.",
                    "Strengths and weaknesses.",
                    "It can be both: more customers pass by (opportunity), but the mall's stores compete with you (threat)."
                ]
            },
            assignments: [
                { title: "Community Needs Survey", rubric: [["Survey of at least fifteen people", 8], ["Results summarized in a table or graph", 6], ["Three business ideas based on the results", 6]], instructions: "Survey at least fifteen people in your community about problems they face and products or services they wish were available nearby. Summarize the answers in a table or graph, then propose three business ideas that respond to the most common needs." },
                { title: "SWOT Analysis of a Business Idea", rubric: [["At least three points in each SWOT box", 12], ["Points correctly classified as internal or external", 4], ["Decision with reasons", 4]], instructions: "Choose one of your business ideas and make a SWOT analysis with at least three points in each box. Then decide whether to go ahead, change, or drop the idea, and explain your decision using your SWOT." },
                { title: "Business Idea Pitch Slides", rubric: [["Clear problem and solution", 8], ["Target customers and what makes the idea different", 7], ["Clear, attractive slides", 5]], instructions: "Make five to seven slides pitching your best business idea: the problem, your product or service, your target customers, what makes it different from competitors, and what you need to start. Submit the slides." }
            ]
        },
        {
            title: "Understanding the Market",
            description: "Market research, segmentation, target market, and competitors",
            term: "2nd Term",
            handout: {
                objectives: [
                    "plan simple market research using primary and secondary data;",
                    "segment a market and choose a target market;",
                    "analyze competitors and state a value proposition."
                ],
                content: [
                    ["h", "1. Market research"],
                    ["p", "Market research collects information about customers, competitors, and the industry. Primary data is collected yourself (surveys, interviews, observation, taste tests). Secondary data was collected by others (government statistics, articles, industry reports)."],
                    ["h", "2. Market segmentation"],
                    ["table", {
                        widths: [0.25, 0.75],
                        labels: true,
                        rows: [
                            ["Basis", "Examples"],
                            ["Geographic", "Barangay, town, province, urban or rural"],
                            ["Demographic", "Age, sex, income, occupation, education"],
                            ["Psychographic", "Lifestyle, values, interests"],
                            ["Behavioral", "How often they buy, brand loyalty, benefits wanted"]
                        ]
                    }],
                    ["p", "The target market is the segment a business chooses to serve. Example: a milk tea stall near a school targets students aged 13 to 18 who want an affordable treat after class."],
                    ["h", "3. Competitors and value proposition"],
                    ["p", "Direct competitors sell the same product; indirect competitors meet the same need differently (a milk tea stall competes with juice and coffee sellers). Study their prices, quality, location, and service."],
                    ["p", "A value proposition is a short statement of why customers should buy from you: For [target customers] who [need], our [product] gives [benefit], unlike [competitor]."],
                    ["note", "Ask before you assume: talk to real potential customers before spending money."]
                ],
                questions: [
                    "Is an online survey you made yourself primary or secondary data?",
                    "Name the four bases of market segmentation.",
                    "What is a target market?",
                    "Give an indirect competitor of a carinderia.",
                    "What should a value proposition tell the customer?"
                ],
                answers: [
                    "Primary data.",
                    "Geographic, demographic, psychographic, and behavioral.",
                    "The segment of the market a business chooses to serve.",
                    "Any reasonable one, such as a fast-food chain or a home food delivery seller.",
                    "Why they should buy from you: the benefit you give that competitors do not."
                ]
            },
            assignments: [
                { title: "Market Research Plan and Results", rubric: [["Clear research questions and method", 6], ["Data from at least twenty respondents", 8], ["Analysis and conclusions", 6]], instructions: "For your business idea, write three research questions, make a short questionnaire, and ask at least twenty possible customers. Present the results in tables or graphs and explain what they tell you about demand, price, and customer preferences." },
                { title: "Customer Profile (Persona)", rubric: [["Complete segment description using the four bases", 8], ["Realistic needs, habits, and buying behavior", 8], ["Visual layout", 4]], instructions: "Based on your research, create one customer persona: a made-up but realistic person who represents your target market. Include geographic, demographic, psychographic, and behavioral details, their needs and problems, and how and where they buy. Present it as a one-page profile." },
                { title: "Competitor Analysis Table", rubric: [["At least three competitors compared on five factors", 10], ["Accurate observations", 6], ["Value proposition based on the analysis", 4]], instructions: "Observe at least three direct or indirect competitors of your business idea. Compare them in a table on price, quality, location, service, and promotion. Then write your own value proposition that shows how your business will be different." }
            ]
        },
        {
            title: "The Marketing Mix",
            description: "Product, price, place, promotion, and the extended Ps for services",
            term: "2nd Term",
            handout: {
                objectives: [
                    "describe the 4Ps and the extended 7Ps of the marketing mix;",
                    "set a price using cost-plus pricing;",
                    "plan a promotion suited to a target market."
                ],
                content: [
                    ["h", "1. The 4Ps"],
                    ["term", "Product", "What you sell: features, quality, packaging, brand name, and the benefit it gives."],
                    ["term", "Price", "What customers pay. It must cover costs, match what customers are willing to pay, and compare well with competitors."],
                    ["term", "Place", "Where and how customers get the product: a stall, delivery, online shop, resellers."],
                    ["term", "Promotion", "How customers learn about it: signs, flyers, social media, word of mouth, discounts, free samples."],
                    ["h", "2. The extended Ps for services"],
                    ["p", "Services add People (the staff who serve customers), Process (the steps customers go through), and Physical evidence (what customers see: the shop's look, receipts, uniforms), making 7Ps."],
                    ["h", "3. Cost-plus pricing"],
                    ["p", "Price = cost per unit + markup. Example: a pack of banana chips costs PHP 20 to make (ingredients, packaging, and a share of other costs). With a 50% markup, the price is 20 + (0.50 x 20) = PHP 30."],
                    ["table", {
                        widths: [0.4, 0.6],
                        labels: true,
                        rows: [
                            ["Other pricing strategies", "Idea"],
                            ["Competitive pricing", "Set the price near competitors' prices."],
                            ["Penetration pricing", "Start low to attract customers, then raise later."],
                            ["Psychological pricing", "PHP 49 instead of PHP 50 looks cheaper."]
                        ]
                    }],
                    ["note", "Promotion must be honest. False claims about a product break consumer protection law (the Consumer Act of the Philippines) and lose customers' trust."]
                ],
                questions: [
                    "What are the 4Ps of marketing?",
                    "Which three Ps are added for services?",
                    "A product costs PHP 40 to make. What is the price with a 25% markup?",
                    "What is penetration pricing?",
                    "Give two low-cost promotion methods for a student business."
                ],
                answers: [
                    "Product, price, place, and promotion.",
                    "People, process, and physical evidence.",
                    "PHP 50.",
                    "Starting with a low price to attract customers, then raising it later.",
                    "Any two: social media posts, flyers, word of mouth, free samples, a simple sign."
                ]
            },
            assignments: [
                { title: "Marketing Mix Plan", rubric: [["Complete and realistic plan for each of the 4Ps", 16], ["Consistent with the target market", 6], ["Clear presentation", 3]], instructions: "Write a marketing mix plan for your business idea. Describe the product (features, packaging, brand name), the price (with a cost-plus computation and a comparison with competitors), the place (how customers will get it), and promotion (at least three methods with costs). Explain how each choice fits your target market." },
                { title: "Product Packaging and Label Design", rubric: [["Attractive, original package or label design", 8], ["Required label information included", 8], ["Explanation of design choices", 4]], instructions: "Design the package or label for your product. Include the brand name, product name, net weight or volume, ingredients (for food), your business name and address, and a best-before date where it applies. Submit a photo of a mock-up or a digital design and explain how it attracts your target market." },
                { title: "Social Media Promotion Campaign", rubric: [["Five planned posts with captions and visuals", 10], ["Posting schedule and target audience", 5], ["Honest, responsible content", 5]], instructions: "Plan a one-week social media campaign for your product: five posts with the visual (made by you or free to use), caption, and posting day and time, and say who each post is meant to reach. Do not post them publicly; submit the plan as a document or slides." }
            ]
        },
        {
            title: "Forms of Business and Registration",
            description: "Sole proprietorship, partnership, corporation, cooperative, and registering a business",
            term: "3rd Term",
            handout: {
                objectives: [
                    "compare the forms of business ownership;",
                    "identify where each form of business is registered;",
                    "list the permits a small business needs to operate."
                ],
                content: [
                    ["h", "1. Forms of business ownership"],
                    ["table", {
                        widths: [0.22, 0.4, 0.38],
                        labels: true,
                        rows: [
                            ["Form", "Features", "Registered with"],
                            ["Sole proprietorship", "One owner; easy to start; the owner is personally liable for all debts", "Department of Trade and Industry (DTI)"],
                            ["Partnership", "Two or more owners share capital, work, profit, and liability", "Securities and Exchange Commission (SEC)"],
                            ["Corporation", "A separate legal person owned by stockholders, whose liability is limited to their investment. Since the Revised Corporation Code of 2019, one person may form a One Person Corporation", "SEC"],
                            ["Cooperative", "Owned and controlled by members who share a common need; one member, one vote", "Cooperative Development Authority (CDA)"]
                        ]
                    }],
                    ["h", "2. Steps to register a small business"],
                    ["term", "1. Register the business name", "DTI for a sole proprietorship; SEC or CDA for the other forms."],
                    ["term", "2. Barangay clearance", "From the barangay where the business is located."],
                    ["term", "3. Mayor's or business permit", "From the city or municipal hall."],
                    ["term", "4. BIR registration", "Register with the Bureau of Internal Revenue for a Taxpayer Identification Number, and issue official receipts or invoices."],
                    ["term", "5. Employer registrations", "If you hire workers: SSS, PhilHealth, and Pag-IBIG."],
                    ["note", "Operating without the required permits can lead to fines or closure. Registering also makes it easier to get loans and win customers' trust."]
                ],
                questions: [
                    "Which form of business is easiest to start?",
                    "Where is a sole proprietorship's business name registered?",
                    "What does limited liability mean for a corporation's stockholders?",
                    "Which agency registers cooperatives?",
                    "List the permits needed after registering the business name."
                ],
                answers: [
                    "Sole proprietorship.",
                    "The Department of Trade and Industry (DTI).",
                    "They can lose only what they invested; their personal property is not used to pay the corporation's debts.",
                    "The Cooperative Development Authority (CDA).",
                    "Barangay clearance, mayor's or business permit, and BIR registration (plus SSS, PhilHealth, and Pag-IBIG if hiring)."
                ]
            },
            assignments: [
                { title: "Forms of Business Comparison Chart", rubric: [["Correct comparison of the four forms on six factors", 12], ["Local example of each form", 4], ["Recommended form for your idea with reasons", 4]], instructions: "Make a chart comparing sole proprietorship, partnership, corporation, and cooperative on ownership, number of owners, liability, how profits are shared, where it is registered, and one advantage and one disadvantage. Give a local example of each, then recommend the best form for your business idea and explain why." },
                { title: "Business Registration Roadmap", rubric: [["All registration steps in the correct order", 10], ["Correct agencies and requirements, checked against official sources", 7], ["Clear flowchart design", 3]], instructions: "Make a flowchart of the steps to legally register and open your business in your city or municipality, from the business name to the permits. For each step, name the agency and the main requirements, using official websites (such as DTI's Business Name Registration System) or your municipal hall as sources." }
            ]
        },
        {
            title: "Business Finance Basics",
            description: "Start-up capital, costs, break-even point, and the income statement",
            term: "3rd Term",
            handout: {
                objectives: [
                    "estimate start-up capital and classify fixed and variable costs;",
                    "compute the break-even point in units and in pesos;",
                    "prepare a simple income statement."
                ],
                content: [
                    ["h", "1. Start-up capital and costs"],
                    ["p", "Start-up capital is the money needed before the business earns: equipment, first stock, permits, and a cash reserve. Running costs are of two kinds."],
                    ["term", "Fixed costs", "Stay the same whatever the sales: rent, permits, a fixed salary."],
                    ["term", "Variable costs", "Change with the number of units made: ingredients, packaging."],
                    ["h", "2. Break-even point"],
                    ["p", "Break-even point (units) = fixed costs / (selling price per unit - variable cost per unit). The difference (price - variable cost) is the contribution margin per unit."],
                    ["p", "Example: fixed costs are PHP 6,000 a month, each item sells for PHP 50, and the variable cost is PHP 30. Contribution margin = PHP 20, so break-even = 6,000 / 20 = 300 units a month, or 300 x 50 = PHP 15,000 in sales. Every item sold beyond 300 adds PHP 20 profit."],
                    ["h", "3. The income statement"],
                    ["table", {
                        widths: [0.6, 0.4],
                        labels: false,
                        rows: [
                            ["Item", "Amount (PHP)"],
                            ["Sales (400 units x 50)", "20,000"],
                            ["Less: cost of goods sold (400 x 30)", "12,000"],
                            ["Gross profit", "8,000"],
                            ["Less: operating expenses (fixed costs)", "6,000"],
                            ["Net income", "2,000"]
                        ]
                    }],
                    ["note", "Keep business money separate from personal money, and record every sale and expense; without records you cannot know your real profit."]
                ],
                questions: [
                    "Classify as fixed or variable: rent, flour, packaging, a business permit.",
                    "What is the contribution margin per unit if price is PHP 80 and variable cost is PHP 50?",
                    "Fixed costs are PHP 9,000 a month, price is PHP 80, and variable cost is PHP 50. Find the break-even point in units.",
                    "What is the difference between gross profit and net income?",
                    "Sales are PHP 30,000, cost of goods sold is PHP 18,000, and operating expenses are PHP 7,000. Find the net income."
                ],
                answers: [
                    "Rent: fixed; flour: variable; packaging: variable; business permit: fixed.",
                    "PHP 30.",
                    "300 units.",
                    "Gross profit is sales minus cost of goods sold; net income also subtracts operating expenses.",
                    "PHP 5,000."
                ]
            },
            assignments: [
                { title: "Start-up Capital Budget", rubric: [["Complete list of start-up items with realistic prices", 10], ["Correct totals", 6], ["Sources of funds identified", 4]], instructions: "List everything needed to start your business (equipment, first stock, permits, packaging, promotion, cash reserve) with quantities and prices from actual stores or online listings. Compute the total start-up capital and explain where the money would come from. A spreadsheet is welcome." },
                { title: "Break-even Analysis", rubric: [["Fixed and variable costs correctly classified", 6], ["Correct break-even point in units and pesos", 10], ["Graph and interpretation", 4]], instructions: "Using your business's realistic costs and price, compute the break-even point in units and in pesos per month. Draw a break-even graph (total cost and total revenue lines) and explain how many units a day you would need to sell to make a profit, and whether that is realistic." },
                { title: "Projected Income Statement", rubric: [["Correctly formatted income statement", 8], ["Realistic sales and cost estimates", 8], ["Interpretation and recommendations", 4]], instructions: "Prepare a projected income statement for one month of your business: sales, cost of goods sold, gross profit, operating expenses, and net income. Explain your estimates, and give two ways to increase net income. A spreadsheet is welcome." }
            ]
        }
    ]
};
