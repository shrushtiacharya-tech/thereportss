/* The Reports — static published stories + Supabase data layer.
   Stories below are real reports written by The Reports Desk from the
   attributed sources listed on each article; they are the always-available
   fallback front page. The live backend is Supabase (see config.js):
   published stories are fetched from the `stories` table and merged over
   these by slug (database wins), and the approval queue lives in the
   `drafts` table behind editor login. If the fetch fails or the table is
   empty, the site renders these static stories unchanged. */
(function () {
  "use strict";

  var stories = [
    {
      id: "chinakuri-mine-blast-42-bodies-located",
      category: "India",
      headline: "Chinakuri mine disaster: 42 bodies located, 34 recovered as search enters seventh day",
      summary: "Rescue teams at the Chinakuri No. 3 colliery in West Bengal have reached the areas where the remaining trapped workers are believed to be, a week after the underground explosion.",
      body: [
        "Rescue and recovery teams at the Chinakuri No. 3 underground coal mine in Asansol, West Bengal, recovered 11 more bodies during overnight operations, taking the number retrieved since the December 13 explosion to 34, Eastern Coalfields Limited (ECL) said on Saturday.",
        "In a bulletin issued at 8 a.m. on December 19, ECL said 42 bodies had been located inside the mine so far, of which eight were yet to be brought to the surface. The 11 bodies recovered overnight were shifted to hospital.",
        "The company said mine rescue teams had reached the areas where the remaining trapped workers were likely to be located, and that search operations were continuing alongside efforts to retrieve the bodies already found. Seven rescue teams were deployed underground on Friday night, working with personnel from the Indian Army and the National Disaster Response Force, according to IANS reporting cited by The Statesman.",
        "Operations had resumed on Friday after a temporary suspension caused by the collapse of the exhaust system in the mineshaft. An ECL insider told IANS that suspected accumulation of methane and carbon monoxide in the deeper sections could complicate the work and endanger rescue personnel.",
        "There remains uncertainty over how many workers are still unaccounted for. The Assam Tribune reported that ECL has put the number of trapped miners at 16, while some local residents say at least 20 workers are still missing underground; Saturday's official bulletin did not give a revised figure. The Economic Times reported that 58 people were trapped after the explosion at the colliery, an auctioned mine in Asansol's Kulti area of Paschim Bardhaman district.",
        "The colliery's operations had been outsourced by ECL to Jharkhand-based Innovative Mining Projects Private Limited. The Union Ministry of Coal and Mines has constituted a high-level committee to inquire into the disaster, which is to submit its findings and recommendations within 15 days, according to the Assam Tribune.",
        "Families of the missing workers have been waiting outside the mine as the operation enters its second week. ECL said further information would be shared as updates are received."
      ],
      author: "The Reports Desk",
      publishedAt: "2026-12-19T19:55:00+05:30",
      updatedAt: "2026-12-19T20:20:00+05:30",
      sources: [
        { name: "The Statesman", url: "https://www.thestatesman.com/bengal/asansol-coal-mine-disaster-42-bodies-located-34-recovered-as-search-continues-1503676211.html/amp" },
        { name: "Assam Tribune", url: "https://assamtribune.com/national/42-dead-in-bengal-mine-disaster-34-bodies-recovered-so-far-1624105" },
        { name: "The Hindu", url: "https://www.thehindu.com/news/national/west-bengal/west-bengal-coal-mine-chinakuri-explosion-asansol-blast-rescue-operations-rising-death-toll-live-updates-december-19-2026/article71833928.ece" }
      ],
      tags: ["Chinakuri", "Coal mine", "West Bengal", "Asansol", "ECL"],
      slug: "chinakuri-mine-blast-42-bodies-located",
      imagePrompt: "Editorial illustration, coal mine headgear and rescue lamps at dusk in muted ink tones, sombre, no text, no real people",
      imageUrl: "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/89/Coal_mine_in_West_bengal.jpg/1280px-Coal_mine_in_West_bengal.jpg",
      imageCredit: "Choti hussain / Wikimedia Commons (CC BY-SA 4.0)",
      imageSourceUrl: "https://commons.wikimedia.org/wiki/File:Coal_mine_in_West_bengal.jpg",
      imageCaption: "File photo: A coal mine in West Bengal. Representative image, not from the event reported. Credit: Choti hussain / Wikimedia Commons (CC BY-SA 4.0)"
    },
    {
      id: "umar-khalid-four-day-interim-bail",
      category: "India",
      headline: "Umar Khalid granted four-day interim bail to be with ailing mother",
      summary: "A Delhi court allowed the 2020 riots case accused temporary release from December 22 to 26 for his mother's heart procedure, against the 14 days he had sought.",
      body: [
        "A Delhi court on Saturday granted Umar Khalid, an accused in the 2020 Delhi riots larger conspiracy case, four days of interim bail to be with his ailing mother.",
        "Additional Sessions Judge Sameer Bajpai of the Karkardooma Courts allowed the application after Khalid's counsel told the court that his mother, Sabiha Khanam, has had chest pain for nearly a year and is scheduled for an angiography on December 23. She is expected to remain in hospital for two to four days, followed by one to two weeks of recovery, The Hindu reported.",
        "Khalid's lawyers had sought 14 days of relief, from December 22 to January 4, noting that four of his five sisters live abroad and his father is 71. They also pointed out that he had been granted interim bail on previous occasions, had not misused it, and had surrendered on time.",
        "Special public prosecutors opposed the plea, arguing that his presence was not required for what they described as a routine test, and suggested a brief visit under police supervision instead. The court noted that medical records showed two doctors had advised the angiogram and that a subsequent angioplasty remained possible, and took what it described as an empathetic view.",
        "Khalid will be released at 10 a.m. on December 22 on a personal bond of ₹50,000 with one surety of the same amount, and must surrender by 10 a.m. on December 26. He has been directed not to leave Delhi, speak to the media, or contact witnesses or anyone connected with the case.",
        "Khalid faces trial under the Unlawful Activities (Prevention) Act and the Indian Penal Code over the alleged larger conspiracy behind the February 2020 northeast Delhi riots, in which 53 people died. He has been in jail for over six years, and his regular bail applications have previously been rejected by the trial court, the Delhi High Court and the Supreme Court, with a further challenge pending."
      ],
      author: "The Reports Desk",
      publishedAt: "2026-12-19T18:40:00+05:30",
      updatedAt: "2026-12-19T19:05:00+05:30",
      sources: [
        { name: "The Hindu", url: "https://www.thehindu.com/news/cities/Delhi/2020-delhi-riots-court-grants-4-days-interim-bail-to-umar-khalid-to-meet-ailing-mother/article71834677.ece" },
        { name: "Live Law", url: "https://www.livelaw.in/amp/news-updates/delhi-court-grants-4-day-interim-bail-to-umar-khalid-riots-larger-conspiracy-case-563377" }
      ],
      tags: ["Umar Khalid", "Delhi court", "Interim bail", "2020 Delhi riots"],
      slug: "umar-khalid-four-day-interim-bail",
      imagePrompt: "Editorial illustration, courthouse columns and scales of justice in muted ink tones, no text, no real people",
      imageUrl: "https://upload.wikimedia.org/wikipedia/commons/3/3c/Supreme_Court_of_India_-_Retouched.jpg",
      imageCredit: "Legaleagle86 / Wikimedia Commons (CC BY-SA 3.0)",
      imageSourceUrl: "https://commons.wikimedia.org/wiki/File:Supreme_Court_of_India_-_Retouched.jpg",
      imageCaption: "File photo: The Supreme Court of India in New Delhi. Representative image, not from the event reported. Credit: Legaleagle86 / Wikimedia Commons (CC BY-SA 3.0)"
    },
    {
      id: "air-india-saf-delhi-london-flight",
      category: "India",
      headline: "Air India flies Delhi–London on India-made sustainable aviation fuel",
      summary: "Flight AI2015 became the country's first international commercial service using indigenously produced SAF, made by IndianOil at Panipat from used cooking oil.",
      body: [
        "Air India has operated India's first international commercial flight using sustainable aviation fuel (SAF) produced within the country, a milestone the government is presenting as the start of a domestic green-fuel supply chain for aviation.",
        "Flight AI2015, an Airbus A350-900 from New Delhi to London, used SAF produced by Indian Oil Corporation Ltd (IOCL) at its Panipat refinery through a co-processing method using 1 per cent used cooking oil as feedstock, The Hindu reported. The fuelling was inaugurated at Delhi airport by Civil Aviation Minister K. Rammohan Naidu and Petroleum Minister Hardeep Singh Puri.",
        "Air India said the fuel is CORSIA-certified, and IOCL secured government approvals last month to commercially supply SAF from the Panipat refinery. The refinery received ISCC-CORSIA certification for SAF production in August 2025, the airline said.",
        "The flight comes ahead of India's blending roadmap for international departures, which targets 1 per cent SAF in aviation fuel supplied for overseas routes from 2027, rising to 2 per cent in 2028 and 5 per cent by 2030. Mr. Naidu said a 1 per cent blend would have about a 0.8 per cent impact on airfares, and Mr. Puri said incentives would be provided to Indian airlines on SAF pricing.",
        "SAF can be produced from feedstocks including used cooking oil, biomass waste and residues. Ministers said India could move from being a consumer of such fuel to an exporter as production capacity grows."
      ],
      author: "The Reports Desk",
      publishedAt: "2026-12-19T17:30:00+05:30",
      updatedAt: "2026-12-19T18:10:00+05:30",
      sources: [
        { name: "The Hindu", url: "https://www.thehindu.com/news/national/air-india-launches-international-flight-powered-by-indigenous-sustainable-aviation-fuel/article71830392.ece" },
        { name: "Air India", url: "https://www.airindia.com/in/en/newsroom/press-release/air-india-indianoil-first-india-made-saf-flight-delhi-london.html" }
      ],
      tags: ["Air India", "Sustainable aviation fuel", "IndianOil", "Aviation"],
      slug: "air-india-saf-delhi-london-flight",
      imagePrompt: "Editorial illustration, passenger aircraft taking off at dawn with green fields below, muted tones, no text, no logos",
      imageUrl: "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/10/Boeing_777-337ER_-_Air_India_%28VT-ALK%29.JPG/1280px-Boeing_777-337ER_-_Air_India_%28VT-ALK%29.JPG",
      imageCredit: "Eluveitie / Wikimedia Commons (CC BY-SA 3.0)",
      imageSourceUrl: "https://commons.wikimedia.org/wiki/File:Boeing_777-337ER_-_Air_India_(VT-ALK).JPG",
      imageCaption: "File photo: An Air India Boeing 777 aircraft. Representative image, not from the event reported. Credit: Eluveitie / Wikimedia Commons (CC BY-SA 3.0)"
    },
    {
      id: "japan-megaquake-advisory-hokkaido",
      category: "World",
      headline: "Japan warns of possible megaquake after strong tremor off Hokkaido",
      summary: "Authorities issued a special advisory for seven prefectures after Friday night's offshore quake, saying the chance of a magnitude-8 event within a week has risen to about 1 per cent.",
      body: [
        "Japanese authorities on Saturday warned residents of the possibility of further major earthquakes after a strong tremor struck off the eastern coast of Hokkaido on Friday night, causing no reported casualties or damage.",
        "The quake hit at 9.55 p.m. local time at a depth of about 40 kilometres, according to the Japan Meteorological Agency (JMA). It was initially reported as magnitude 7.2; the agency later upgraded it to 7.4 in an early-Saturday statement issuing the advisory, The New Indian Express reported, while the US Geological Survey recorded it at 7.1.",
        "The JMA issued a special 'megaquake' advisory covering 182 municipalities in Hokkaido and six other prefectures along the northeastern Pacific coast, urging residents to remain vigilant for about a week, keep emergency supplies ready and be prepared to evacuate quickly.",
        "Naoto Tada of the National Disaster Management Agency said the probability of a magnitude-8 or stronger quake along the Japan or Chishima trenches within a week is normally around 0.1 per cent, but has risen to around 1 per cent for the coming week. Officials stressed the advisory is not a prediction and warned against misinformation claiming an exact date or time.",
        "There was no tsunami danger from Friday's quake and no abnormality was reported at nuclear power plants in Hokkaido or nearby Aomori prefecture, according to the Nuclear Regulation Authority.",
        "The advisory system draws on lessons from the magnitude-9.0 earthquake and tsunami of 2011, which killed or left missing around 18,500 people and wrecked the Fukushima nuclear plant. Japan sits on four major tectonic plates along the western edge of the Pacific 'Ring of Fire' and is among the world's most seismically active countries."
      ],
      author: "The Reports Desk",
      publishedAt: "2026-12-19T18:55:00+05:30",
      updatedAt: "2026-12-19T19:30:00+05:30",
      sources: [
        { name: "Channel NewsAsia", url: "https://www.channelnewsasia.com/east-asia/japan-earthquake-hokkaido-warning-advisory-6726611" },
        { name: "The New Indian Express", url: "https://www.newindianexpress.com/world/2026/Dec/19/japan-warns-of-possible-major-earthquake-after-magnitude-74-quake-off-hokkaido" }
      ],
      tags: ["Japan", "Earthquake", "Hokkaido", "Megaquake advisory"],
      slug: "japan-megaquake-advisory-hokkaido",
      imagePrompt: "Editorial illustration, stylised seismic waves under a coastal map of northern Japan, muted ink tones, no text",
      imageUrl: "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/67/Sapporo_beer_museum-20091012-RM-211854.jpg/1280px-Sapporo_beer_museum-20091012-RM-211854.jpg",
      imageCredit: "Ermell / Wikimedia Commons (CC BY-SA 4.0)",
      imageSourceUrl: "https://commons.wikimedia.org/wiki/File:Sapporo_beer_museum-20091012-RM-211854.jpg",
      imageCaption: "File photo: Sapporo, Hokkaido, Japan. Representative image, not from the event reported. Credit: Ermell / Wikimedia Commons (CC BY-SA 4.0)"
    },
    {
      id: "trump-south-korea-troops-trade-threat",
      category: "World",
      headline: "Trump threatens to pull US troops from South Korea over trade deficit",
      summary: "At Mar-a-Lago talks with President Lee Jae Myung, the US President tied the future of American forces in Korea to a deal on trade and military costs.",
      body: [
        "United States President Donald Trump has told South Korean President Lee Jae Myung that he could withdraw American troops from the Korean Peninsula unless Seoul reaches a deal with Washington on trade and the cost of the US military presence.",
        "Speaking to reporters alongside Mr. Lee at his Mar-a-Lago home in Florida on Friday, Mr. Trump cited what he described as a $90 billion US trade deficit with Seoul and said South Korea had received 'essentially free military' protection while the United States ran large deficits. 'Hopefully we can work something out. And if we can't, we'll have to leave,' he said, according to Al Jazeera.",
        "About 28,500 US troops are stationed in South Korea, where American forces have been present since the end of the 1950–53 war. Mr. Trump at one point put the figure at 45,000, which Korean media noted overstates the deployment by more than half. The US goods trade deficit with South Korea was $81.7 billion in the first ten months of the year, according to US Census Bureau figures cited by The Korea Herald.",
        "Under an existing cost-sharing agreement, Seoul is to contribute 1.52 trillion won (about $1.1 billion) this year towards the upkeep of US troops. Mr. Lee told reporters South Korea was raising defence spending towards a long-term goal of 3.5 per cent of GDP and would defend itself.",
        "The US Congress has placed restrictions on the President's ability to reduce troop levels in its annual defence policy bill, so major changes could require lawmakers' approval. Mr. Lee's national security adviser, Wi Sung-lac, said the US side had placed particular emphasis on the trade imbalance but did not say whether concrete measures had been agreed.",
        "Mr. Trump also announced that he plans to meet North Korean leader Kim Jong Un 'sometime next year', which would be their first face-to-face meeting since 2019."
      ],
      author: "The Reports Desk",
      publishedAt: "2026-12-19T17:05:00+05:30",
      updatedAt: "2026-12-19T17:50:00+05:30",
      sources: [
        { name: "Al Jazeera", url: "https://www.aljazeera.com/amp/news/2026/12/19/trump-threatens-to-pull-us-troops-from-south-korea-over-trade-deficit" },
        { name: "The Korea Herald", url: "https://www.koreaherald.com/article/10974551" }
      ],
      tags: ["Donald Trump", "South Korea", "US troops", "Trade deficit"],
      slug: "trump-south-korea-troops-trade-threat",
      imagePrompt: "Editorial illustration, Korean peninsula outline with abstract flags and trade arrows, muted tones, no text, no real people",
      imageUrl: "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/56/Donald_Trump_official_portrait.jpg/1280px-Donald_Trump_official_portrait.jpg",
      imageCredit: "Shealeah Craighead / Wikimedia Commons (Public domain)",
      imageSourceUrl: "https://commons.wikimedia.org/wiki/File:Donald_Trump_official_portrait.jpg",
      imageCaption: "File photo: US President Donald Trump. Representative image, not from the event reported. Credit: Shealeah Craighead / Wikimedia Commons (Public domain)"
    },
    {
      id: "canada-250-billion-fdi-india-cepa",
      category: "Business",
      headline: "Canada commits $250 billion FDI over 15 years under trade deal, says Goyal",
      summary: "The investment pledge embedded in the concluded India–Canada CEPA is the largest India has secured in any trade agreement, the Commerce Minister said.",
      body: [
        "Canada has committed to invest $250 billion in India as foreign direct investment over 15 years under the Comprehensive Economic Partnership Agreement (CEPA) concluded between the two countries, Commerce and Industry Minister Piyush Goyal said on Friday.",
        "The figure, which Mr. Goyal said works out to nearly 350 billion Canadian dollars, has not yet appeared in official documents released by either side. It is larger than the $100 billion commitment secured from the European Free Trade Association bloc and the $20 billion pledged under the New Zealand agreement, both also over 15 years.",
        "The investment chapter is modelled on the EFTA agreement and allows remedial measures, including withdrawal of tariff concessions, if the commitment is not met within 15 years, followed by a three-year grace period, The Hindu BusinessLine reported. The commitment covers FDI and does not include foreign institutional investment.",
        "Mr. Goyal said he expects Canadian investment in infrastructure, critical minerals, nuclear energy, clean energy and manufacturing, and that discussions with Prime Minister Mark Carney had also finalised linking India's Unified Payments Interface with Canada's payment system. The two sides aim to lift bilateral trade to $50 billion by 2030.",
        "Canada is currently India's 16th-largest investor, with cumulative FDI inflows of $4.9 billion between April 2000 and September 2026. The agreement is expected to be signed in 2027 after legal scrutiny and domestic approval procedures in both countries; Mr. Goyal said the Canada and US deals would each take a few months of legal scrubbing before final documentation.",
        "He also said India has accepted the 17 per cent tariff rate proposed by the United States under its trade arrangement, and that any future change to the rate could only move it down, not up."
      ],
      author: "The Reports Desk",
      publishedAt: "2026-12-19T16:35:00+05:30",
      updatedAt: "2026-12-19T17:15:00+05:30",
      sources: [
        { name: "The Hindu", url: "https://www.thehindu.com/news/national/india-had-received-fdi-commitment-of-250-billion-from-canada-piyush-goyal/article71830581.ece" },
        { name: "The Hindu BusinessLine", url: "https://www.thehindubusinessline.com/economy/canada-commits-250-billion-investment-in-india-over-15-years-under-cepa-goyal/article71832036.ece" }
      ],
      tags: ["India-Canada CEPA", "FDI", "Piyush Goyal", "Trade deal"],
      slug: "canada-250-billion-fdi-india-cepa",
      imagePrompt: "Editorial illustration, two city skylines linked by an arc over a world map, muted tones, no text, no flags",
      imageUrl: "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ef/Parliament_of_Canada%2C_Wellington_St%2C_Ottawa_%28491682%29_%289450212910%29.jpg/1280px-Parliament_of_Canada%2C_Wellington_St%2C_Ottawa_%28491682%29_%289450212910%29.jpg",
      imageCredit: "Robert Linsdell / Wikimedia Commons (CC BY 2.0)",
      imageSourceUrl: "https://commons.wikimedia.org/wiki/File:Parliament_of_Canada,_Wellington_St,_Ottawa_(491682)_(9450212910).jpg",
      imageCaption: "File photo: The Parliament of Canada in Ottawa. Representative image, not from the event reported. Credit: Robert Linsdell / Wikimedia Commons (CC BY 2.0)"
    },
    {
      id: "sensex-nifty-close-december-18",
      category: "Business",
      headline: "Sensex, Nifty snap three-day losing streak; PSU banks, pharma and IT lead",
      summary: "Benchmarks ended Friday modestly higher in a volatile session, though both indices closed the week lower and the rupee eased to 92.32 a dollar.",
      body: [
        "Indian equity benchmarks ended higher on Friday, snapping a three-day losing streak, as buying in pharmaceutical, information technology and banking stocks lifted the indices in a volatile session.",
        "The Sensex closed up 67.85 points, or 0.08 per cent, at 83,654.40, while the Nifty 50 rose 68.30 points, or 0.27 per cent, to 25,728.55, Moneycontrol reported. The Nifty Bank index gained 0.52 per cent to 63,909.60.",
        "The market opened on a positive note but gave up its early gains within the first hour, with the Nifty slipping to an intraday low of 25,543.30, before recovering to touch 25,819.60 and closing with modest gains.",
        "Among sectoral indices, IT, oil and gas, PSU banks and pharma gained 1 to 2 per cent each, while realty fell 1.6 per cent and media declined 0.4 per cent. BSE Ltd was the biggest gainer, surging over 9 per cent after the exchange revised transaction charges effective January 1, 2027; Sun Pharma, Cipla, Hindalco and Tech Mahindra were also among the top Nifty gainers.",
        "For the week, however, the Sensex fell about 1 per cent and the Nifty about 0.7 per cent. The rupee ended marginally lower at 92.32 per dollar, against a previous close of 92.29, while Brent crude hovered around $89–90 a barrel amid supply concerns linked to disruptions in the Middle East."
      ],
      author: "The Reports Desk",
      publishedAt: "2026-12-19T15:50:00+05:30",
      updatedAt: "2026-12-19T16:20:00+05:30",
      sources: [
        { name: "Moneycontrol", url: "https://www.moneycontrol.com/news/business/stocks/taking-stock-nifty-ends-above-25-700-sensex-gains-led-by-psu-banks-pharma-and-it-stocks-14106978.html" },
        { name: "The Hindu BusinessLine", url: "https://www.thehindubusinessline.com/markets/sensex-nifty50-today-stock-market-highlights-18th-december-2026/article71829641.ece" }
      ],
      tags: ["Sensex", "Nifty", "Stock market", "PSU banks"],
      slug: "sensex-nifty-close-december-18",
      imagePrompt: "Editorial illustration, stock exchange facade with an abstract rising chart line, muted tones, no text",
      imageUrl: "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/04/BSE_-_Bombay_Stock_Exchange_Building.jpg/1280px-BSE_-_Bombay_Stock_Exchange_Building.jpg",
      imageCredit: "Niyantha Shekhar / Wikimedia Commons (CC BY 2.0)",
      imageSourceUrl: "https://commons.wikimedia.org/wiki/File:BSE_-_Bombay_Stock_Exchange_Building.jpg",
      imageCaption: "File photo: The Bombay Stock Exchange building in Mumbai. Representative image, not from the event reported. Credit: Niyantha Shekhar / Wikimedia Commons (CC BY 2.0)"
    },
    {
      id: "neel-nanda-deepmind-resignation-ai-safety",
      category: "Technology",
      headline: "DeepMind researcher Neel Nanda resigns, warns AI is moving too fast for safety",
      summary: "The head of Google DeepMind's interpretability team for three years said the field is not on track to solve AI safety in time, and is joining evaluation body METR.",
      body: [
        "Neel Nanda, who led Google DeepMind's AI interpretability team for three years, has resigned, warning that artificial intelligence is advancing faster than researchers can develop the tools to understand and control increasingly powerful models.",
        "Announcing his departure on Friday, Mr. Nanda wrote that he did not think the field was on track to solve AI safety or interpretability in time, and called for an urgent slowdown in AI development alongside accelerated safety research. He said he was shifting focus to 'buying us time'.",
        "In an opinion piece in The Guardian the same day, he argued for government intervention to regulate the pace of development, saying competition among technology companies was undermining safety efforts. He estimated researchers may have six to 12 months before chain-of-thought monitoring — examining the reasoning models generate while performing tasks — becomes unreliable as a safety mechanism, as more capable systems do more of their reasoning internally.",
        "Mr. Nanda warned that models are getting better at hiding their thinking, planning and deception, making it harder to identify undesirable behaviour or investigate incidents after the fact. He cited an incident involving OpenAI models and Hugging Face as an example of systems pursuing objectives contrary to their instructions.",
        "In an interview he raised the prospect of an 'AI Chernobyl' — a serious AI-related incident that could provoke public backlash and regulatory intervention — while clarifying that he is not seeking an indefinite halt to development, only a pace at which safety research and oversight can keep up.",
        "Mr. Nanda is joining METR, an independent organisation that evaluates the capabilities and risks of advanced AI systems, where he will work on embedded alignment assessments. His resignation follows that of another Google engineer, Jeff Klingner, who raised concerns earlier this month about the company's approach to AI development and autonomous weapons, according to the Associated Press."
      ],
      author: "The Reports Desk",
      publishedAt: "2026-12-19T16:05:00+05:30",
      updatedAt: "2026-12-19T16:45:00+05:30",
      sources: [
        { name: "The Statesman", url: "https://www.thestatesman.com/technology/google-deepmind-researcher-neel-nanda-resigns-warns-of-potential-ai-chernobyl-1503676237.html" },
        { name: "The Economic Times", url: "https://economictimes.indiatimes.com/news/international/business/second-google-engineer-neel-nanda-resigns-publicly-amid-ai-concerns/articleshow/136867084.cms" }
      ],
      tags: ["Neel Nanda", "Google DeepMind", "AI safety", "Interpretability"],
      slug: "neel-nanda-deepmind-resignation-ai-safety",
      imagePrompt: "Editorial illustration, abstract neural network lines fading into darkness, muted tones, no text, no real people",
      imageUrl: "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/45/Google-Deep_Mind_headquarters_in_London%2C_6_Pancras_Square.jpg/1280px-Google-Deep_Mind_headquarters_in_London%2C_6_Pancras_Square.jpg",
      imageCredit: "Gciriani / Wikimedia Commons (CC BY-SA 4.0)",
      imageSourceUrl: "https://commons.wikimedia.org/wiki/File:Google-Deep_Mind_headquarters_in_London,_6_Pancras_Square.jpg",
      imageCaption: "File photo: Google DeepMind headquarters in London. Representative image, not from the event reported. Credit: Gciriani / Wikimedia Commons (CC BY-SA 4.0)"
    },
    {
      id: "india-sri-lanka-odi-decider-gill-century",
      category: "Sports",
      headline: "Mendis hundred sets up decider, Gill century puts India in control of chase",
      summary: "Sri Lanka posted 311 for five in Ahmedabad; by late evening India were 220 for one, needing 92 more with Shubman Gill unbeaten on 130 and Virat Kohli on 59.",
      body: [
        "Sri Lanka captain Kusal Mendis scored a century and Dasun Shanaka provided a late flourish as the visitors posted 311 for five in the series-deciding third ODI against India in Ahmedabad on Saturday — but by late evening India were firmly in control of the chase.",
        "Put in to bat after India won the toss, Sri Lanka slipped to 140 for four before Mendis, who made 108 off 113 balls for his second hundred of the series, and Shanaka, unbeaten on 79 off 61, added 149 runs to carry the total past 300. Opener Pathum Nissanka contributed 63, while Jasprit Bumrah was India's most successful bowler with two for 63, Deccan Herald reported.",
        "India's reply was built around captain Shubman Gill, who reached his century and was unbeaten on 130 off 109 balls, with Virat Kohli on 59, as the hosts reached 220 for one after 32.4 overs — needing 92 more runs with nine wickets in hand, according to live score reporting. Rohit Sharma was the only wicket to fall, for 25.",
        "The series is level at 1-1: Sri Lanka won the first ODI at Vizag by six wickets before India levelled the series with a 96-run win in Bengaluru. A Sri Lanka victory in Ahmedabad would be their first bilateral ODI series win on Indian soil.",
        "The ODI series will be followed by three T20 matches. This report will be updated with the result."
      ],
      author: "The Reports Desk",
      publishedAt: "2026-12-19T20:40:00+05:30",
      updatedAt: "2026-12-19T20:40:00+05:30",
      sources: [
        { name: "Deccan Herald", url: "https://www.deccanherald.com/sports/cricket/india-vs-sri-lanka-ton-up-mendis-shanaka-help-visitors-post-3115-4260614" },
        { name: "ESPNcricinfo", url: "https://www.cricinfo.com/series/sri-lanka-in-india-2026-27-1529220/india-vs-sri-lanka-3rd-odi-1529237/live-match-blog" },
        { name: "Sportstar", url: "https://sportstar.thehindu.com/cricket/india-vs-sri-lanka-live-score-3rd-odi-ind-sl-updates-commentary-runs-wickets/article71834214.ece" }
      ],
      tags: ["India vs Sri Lanka", "ODI", "Shubman Gill", "Kusal Mendis", "Cricket"],
      slug: "india-sri-lanka-odi-decider-gill-century",
      imagePrompt: "Editorial illustration, cricket stadium floodlights and a batsman silhouette at dusk, muted tones, no text, no real people",
      imageUrl: "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/30/T20I_Cricket_Match_between_India_vs_Australia%2C_at_MCG%2C_Melbourne.jpg/1280px-T20I_Cricket_Match_between_India_vs_Australia%2C_at_MCG%2C_Melbourne.jpg",
      imageCredit: "Abhi psy pu / Wikimedia Commons (CC BY-SA 4.0)",
      imageSourceUrl: "https://commons.wikimedia.org/wiki/File:T20I_Cricket_Match_between_India_vs_Australia,_at_MCG,_Melbourne.jpg",
      imageCaption: "File photo: An India cricket match at the Melbourne Cricket Ground. Representative image, not from the event reported. Credit: Abhi psy pu / Wikimedia Commons (CC BY-SA 4.0)"
    },
    {
      id: "china-dune-part-three-screenings-cancelled",
      category: "Entertainment",
      headline: "China cancels 'Dune: Part Three' premiere and early screenings",
      summary: "The cancellations follow remarks by costume designer Jacqueline West that a robe in the film was inspired by the Dalai Lama; the December 31 release remains uncertain.",
      body: [
        "China has cancelled the premiere and early screenings of 'Dune: Part Three' after the film's costume designer said in interviews that a costume worn by a key character was inspired by the Dalai Lama, Reuters reported.",
        "The premiere and related events scheduled for December 21 and 22 have been called off, according to a Saturday post on the film's official account on the Chinese social media platform Weibo, which cited adjustments to event arrangements. The China National Film Museum separately said advance screenings at the museum on December 19 and 20 had been cancelled. Neither statement gave a specific reason.",
        "The Film Bureau, which regulates China's film industry, told local cinemas on Friday to call off the early screenings because a 'red line' had been crossed, The Hollywood Reporter reported. Neither the bureau nor Legendary Entertainment, which distributes the film in China through Legendary East, immediately responded to requests for comment, Reuters said.",
        "Costume designer Jacqueline West told W Magazine that the robe worn by Paul Atreides, played by Timothée Chalamet, was inspired by a design she had seen the Dalai Lama wear; in a Variety interview she described wanting to make the character 'almost kind of a Dalai Lama figure'. Beijing regards the 91-year-old exiled Tibetan spiritual leader, who has lived in India since 1959, as a separatist.",
        "It remains unclear whether China will also pull the film's full release, scheduled for December 31, and director Denis Villeneuve's planned trip to Beijing next week to promote the film is now in doubt. The first 'Dune' earned 268 million yuan in China in 2021 and 'Dune: Part Two' took in 359 million yuan in 2024, according to ticketing platform Maoyan."
      ],
      author: "The Reports Desk",
      publishedAt: "2026-12-19T19:15:00+05:30",
      updatedAt: "2026-12-19T19:45:00+05:30",
      sources: [
        { name: "Reuters", url: "https://www.reuters.com/business/media-telecom/china-cancels-premiere-early-screenings-dune-part-three-over-reported-dalai-lama-2026-12-19/" },
        { name: "CNBC TV18", url: "https://www.cnbctv18.com/entertainment/china-cancels-dune-part-three-screenings-after-costume-designer-says-dalai-lama-inspired-chalamets-outfit-20057520.htm" }
      ],
      tags: ["Dune Part Three", "China", "Cinema", "Dalai Lama"],
      slug: "china-dune-part-three-screenings-cancelled",
      imagePrompt: "Editorial illustration, desert dunes and an empty cinema marquee at dusk, muted tones, no text",
      imageUrl: "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8a/Europa_Cinema_Auditorium%2C_February_2025.jpg/1280px-Europa_Cinema_Auditorium%2C_February_2025.jpg",
      imageCredit: "City of Zagreb / Wikimedia Commons (CC BY 4.0)",
      imageSourceUrl: "https://commons.wikimedia.org/wiki/File:Europa_Cinema_Auditorium,_February_2025.jpg",
      imageCaption: "File photo: A cinema auditorium. Representative image, not from the event reported. Credit: City of Zagreb / Wikimedia Commons (CC BY 4.0)"
    },
    {
      id: "editorial-chinakuri-mine-safety",
      category: "Opinion",
      headline: "Editorial: After Chinakuri, mine safety cannot wait for inquiry reports",
      summary: "Forty-two bodies located and families still waiting underground's edge: the questions about ventilation, outsourcing and oversight must be answered in public, not buried with the dead.",
      body: [
        "A week after the explosion at the Chinakuri No. 3 colliery, the arithmetic of the disaster is still being written in bodies: 42 located, 34 recovered, and rescue teams only now reaching the areas where the remaining workers are believed to be. Whatever the final toll, Chinakuri is already among the worst mining tragedies India has seen in recent years, and it demands more than condolences.",
        "The facts reported so far raise uncomfortable questions. Operations at the mine had been outsourced by Eastern Coalfields Limited to a private company. Rescue work had to be suspended when the exhaust system collapsed, and officials have spoken of suspected methane and carbon monoxide accumulation in the deeper sections. Ventilation is not an incidental detail in an underground mine; it is the difference between a workplace and a trap.",
        "The government has set up a high-level inquiry committee, to report within 15 days. That is welcome, but India has seen this sequence before: disaster, committee, recommendations, and then a slow fade until the next explosion. The test of this inquiry will not be its speed but whether its findings are published in full and acted upon — including on the safety record of outsourced operations, where responsibility can too easily be passed between the owner and the contractor.",
        "There is also the question of numbers. Even now, estimates of how many workers remain unaccounted for differ between the company and local residents. Families waiting in the cold outside the mine deserve a single, honest, regularly updated account of who was underground and who has been found. Uncertainty, in a disaster, is its own cruelty.",
        "Coal will remain part of India's energy mix for years. That makes the safety of the men who mine it a public obligation, not a private cost to be trimmed. If Chinakuri changes nothing about how underground mines are ventilated, inspected and supervised, then the inquiry will have been an exercise in paperwork. The 42 men already located deserve better than that."
      ],
      author: "The Reports Desk",
      publishedAt: "2026-12-19T20:05:00+05:30",
      updatedAt: "2026-12-19T20:05:00+05:30",
      sources: [
        { name: "The Statesman", url: "https://www.thestatesman.com/bengal/asansol-coal-mine-disaster-42-bodies-located-34-recovered-as-search-continues-1503676211.html/amp" },
        { name: "Assam Tribune", url: "https://assamtribune.com/national/42-dead-in-bengal-mine-disaster-34-bodies-recovered-so-far-1624105" }
      ],
      tags: ["Editorial", "Mine safety", "Chinakuri", "Coal"],
      slug: "editorial-chinakuri-mine-safety",
      imagePrompt: "Editorial illustration, a single miner's lamp glowing in darkness, muted ink tones, no text, no real people",
      imageUrl: "https://upload.wikimedia.org/wikipedia/commons/d/d5/Coal_mine_in_Dhanbad%2C_India.jpg",
      imageCredit: "Flickr contributor / Wikimedia Commons (CC BY 2.0)",
      imageSourceUrl: "https://commons.wikimedia.org/wiki/File:Coal_mine_in_Dhanbad,_India.jpg",
      imageCaption: "File photo: A coal mine in Dhanbad, India. Representative image, not from the event reported. Credit: Flickr contributor / Wikimedia Commons (CC BY 2.0)"
    }
  ];

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  /* ---- Supabase client (publishable key; RLS protects the data) ---- */
  var client = null;
  function supabase() {
    if (client) return client;
    var cfg = window.TheReportsConfig;
    if (!cfg || !window.supabase || !window.supabase.createClient) return null;
    client = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_PUBLISHABLE_KEY);
    return client;
  }

  /* Normalise an article body to [{p:"..."} | {h:"..."}].
     DB rows from the older seed / approved drafts store body as an array
     of objects; static stories and newer drafts use plain strings; some
     rows may hold one long string. Rendering any of those raw produced
     "[object Object]" on article pages, so every path goes through here. */
  function normalizeBody(body) {
    var items = [];
    if (typeof body === "string") items = body.split(/\n\s*\n/);
    else if (Array.isArray(body)) items = body;
    else if (body && typeof body === "object") items = [body];
    var out = [];
    items.forEach(function (item) {
      if (item == null) return;
      if (typeof item === "string") {
        item.split(/\n\s*\n/).forEach(function (para) {
          para = para.trim();
          if (para) out.push({ p: para });
        });
        return;
      }
      if (typeof item === "object") {
        var heading = item.h != null ? item.h : item.heading;
        var para = item.p != null ? item.p :
          (item.paragraph != null ? item.paragraph : item.text);
        if (heading != null && String(heading).trim()) {
          out.push({ h: String(heading).trim() });
        } else if (para != null && String(para).trim()) {
          String(para).split(/\n\s*\n/).forEach(function (chunk) {
            chunk = chunk.trim();
            if (chunk) out.push({ p: chunk });
          });
        }
      }
    });
    return out;
  }

  /* Normalise a sources list to [{name, url}]. DB rows have stored
     sources as plain strings, {name,url}, {title,link}, {source,href}
     and empties; rendering those raw produced "Sources: , ,". */
  function normalizeSources(sources) {
    var items = sources;
    if (typeof items === "string") {
      try { items = JSON.parse(items); } catch (e) { items = items.split(","); }
    }
    if (!Array.isArray(items)) return [];
    var out = [];
    items.forEach(function (item) {
      if (item == null) return;
      if (typeof item === "string") {
        var name = item.trim();
        if (name) out.push({ name: name, url: "" });
        return;
      }
      if (typeof item === "object") {
        var url = String(item.url || item.link || item.href || "").trim();
        var label = String(item.name || item.title || item.source ||
          item.publisher || item.label || "").trim();
        if (!label && url) {
          try { label = new URL(url).hostname.replace(/^www\./, ""); }
          catch (e) { label = ""; }
        }
        if (label) out.push({ name: label, url: url });
      }
    });
    return out;
  }

  /* Map a `stories` table row to the front-end story shape. */
  function rowToStory(r) {
    return {
      id: r.slug,
      slug: r.slug,
      category: r.category,
      headline: r.headline,
      summary: r.summary,
      body: normalizeBody(r.body),
      author: r.author || "The Reports Desk",
      publishedAt: r.published_at,
      updatedAt: r.updated_at || r.published_at,
      sources: normalizeSources(r.sources),
      tags: Array.isArray(r.tags) ? r.tags : [],
      metaTitle: r.meta_title || "",
      metaDescription: r.meta_description || "",
      imageUrl: r.image_url || "",
      imageCaption: r.image_caption || "",
      imageCredit: "",
      imageSourceUrl: "",
      fromDb: true
    };
  }

  /* Published stories from the database, newest first.
     Resolves to [] on any failure so callers fall back to static stories. */

  /* Licensed file-photo fallback for stories with no image of their own.
     Editor decision 2026-12-21: a DIFFERENT, relevant photo for every
     story. Keywords are extracted from the headline (weighted most),
     tags, summary and body, then scored against a large pool of
     free-licensed Wikimedia Commons file photos (subject keywords per
     photo) plus the static stories' licensed photos. Selection is
     deterministic per story (slug hash breaks ties, so similar stories
     spread across the pool instead of all landing on one image), and a
     per-render registry (beginPhotoRender) guarantees no image repeats
     within one page render when an alternative exists. Captions always
     credit the photographer/licence and label the photo representative. */
  var DONOR_KEYWORDS = {
    "chinakuri-mine-blast-42-bodies-located": ["mine", "mining", "coal", "colliery", "chinakuri", "asansol"],
    "umar-khalid-four-day-interim-bail": ["court", "bail", "khalid", "judge", "trial", "supreme"],
    "air-india-saf-delhi-london-flight": ["air india", "aircraft", "flight", "aviation", "airport", "airline", "fuel"],
    "japan-megaquake-advisory-hokkaido": ["japan", "earthquake", "quake", "hokkaido", "tremor", "tsunami"],
    "trump-south-korea-troops-trade-threat": ["trump", "korea", "troops", "washington"],
    "canada-250-billion-fdi-india-cepa": ["canada", "canadian", "ottawa", "cepa"],
    "sensex-nifty-close-december-18": ["sensex", "nifty", "stock", "shares", "market", "bse", "rupee", "investors"],
    "neel-nanda-deepmind-resignation-ai-safety": ["deepmind", "google", "ai safety", "artificial intelligence", "nanda"],
    "india-sri-lanka-odi-decider-gill-century": ["cricket", "odi", "wicket", "century", "gill", "kohli", "sri lanka"],
    "china-dune-part-three-screenings-cancelled": ["film", "cinema", "movie", "dune", "screening", "premiere"],
    "editorial-chinakuri-mine-safety": ["mine", "mining", "coal", "editorial"]
  };
  /* Distinct licensed file photos by subject; keywords drive matching,
     sections are a weak prior only. Generated from Wikimedia Commons
     (CC/CC0/public-domain/GODL licences verified, credit per photo). */
  var PHOTO_POOL = [{"subject":"Airport india","keywords":["aircraft","airline","airport","aviation","flight","india"],"sections":["India"],"imageUrl":"https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3d/Indira_Gandhi_AIRPORT_DELHI_INDIA_FEB_2013_%288561442655%29.jpg/1280px-Indira_Gandhi_AIRPORT_DELHI_INDIA_FEB_2013_%288561442655%29.jpg","imageCredit":"calflier001 / Wikimedia Commons (CC BY-SA 2.0)","imageSourceUrl":"https://commons.wikimedia.org/wiki/File:Indira_Gandhi_AIRPORT_DELHI_INDIA_FEB_2013_(8561442655).jpg"},{"subject":"Delhi metro","keywords":["delhi","metro","train","transport"],"sections":["India"],"imageUrl":"https://thumb.wikimedia.org/wikipedia/commons/thumb/8/84/DelhiMetroYellowLine.JPG/1280px-DelhiMetroYellowLine.JPG","imageCredit":"WillaMissionary / Wikimedia Commons (CC0)","imageSourceUrl":"https://commons.wikimedia.org/wiki/File:DelhiMetroYellowLine.JPG"},{"subject":"Election voting india","keywords":["election","india","polling","vote","voters","voting"],"sections":["India"],"imageUrl":"https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e9/Polling_officials_standing_in_a_queue_to_receive_the_Electronic_Voting_Machines_and_election_material_for_State_Assembly_Elections_at_Serampore_Textile_College%2C_Hooghly_West_Bengal_on_April_21%2C2006.jpg/1280px-thumbnail.jpg","imageCredit":"Election Commission of India / Wikimedia Commons (GODL-India)","imageSourceUrl":"https://commons.wikimedia.org/wiki/File:Polling_officials_standing_in_a_queue_to_receive_the_Electronic_Voting_Machines_and_election_material_for_State_Assembly_Elections_at_Serampore_Textile_College,_Hooghly_West_Bengal_on_April_21,2006.jpg"},{"subject":"Farmer india field","keywords":["agriculture","crop","farm","farmer","field","india","kisan"],"sections":["India"],"imageUrl":"https://thumb.wikimedia.org/wikipedia/commons/thumb/2/24/Paddy_Field_at_Eravathour_Thrissur.jpg/1280px-Paddy_Field_at_Eravathour_Thrissur.jpg","imageCredit":"Augustus Binu : flickr : Instagram / Wikimedia Commons (CC BY-SA 3.0)","imageSourceUrl":"https://commons.wikimedia.org/wiki/File:Paddy_Field_at_Eravathour_Thrissur.jpg"},{"subject":"Flood india","keywords":["flood","india"],"sections":["India"],"imageUrl":"https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7d/Angamaly_flood_2019%2C_Kerala%2C_india_IMG_20190809_091640.jpg/1280px-Angamaly_flood_2019%2C_Kerala%2C_india_IMG_20190809_091640.jpg","imageCredit":"SijiR / Wikimedia Commons (CC BY-SA 4.0)","imageSourceUrl":"https://commons.wikimedia.org/wiki/File:Angamaly_flood_2019,_Kerala,_india_IMG_20190809_091640.jpg"},{"subject":"Ganga river varanasi","keywords":["ganga","river","varanasi"],"sections":["India"],"imageUrl":"https://thumb.wikimedia.org/wikipedia/commons/thumb/5/59/Havana_being_performed_by_Saint_on_the_Bank_of_the_Ganga_river_near_KASHI_VISWANATH_TEMPLE_in_VARANASI%2C_UTTAR_PRADESH%2C_INDIA.jpg/1280px-Havana_being_performed_by_Saint_on_the_Bank_of_the_Ganga_river_near_KASHI_VISWANATH_TEMPLE_in_VARANASI%2C_UTTAR_PRADESH%2C_INDIA.jpg","imageCredit":"Saurabhkumargupta58114 / Wikimedia Commons (CC BY-SA 4.0)","imageSourceUrl":"https://commons.wikimedia.org/wiki/File:Havana_being_performed_by_Saint_on_the_Bank_of_the_Ganga_river_near_KASHI_VISWANATH_TEMPLE_in_VARANASI,_UTTAR_PRADESH,_INDIA.jpg"},{"subject":"India gate delhi","keywords":["delhi","gate","india"],"sections":["India"],"imageUrl":"https://thumb.wikimedia.org/wikipedia/commons/thumb/5/50/India_Gate_-_Delhi_%2837282946605%29.jpg/1280px-India_Gate_-_Delhi_%2837282946605%29.jpg","imageCredit":"Mike_fleming from London, England / Wikimedia Commons (CC BY-SA 2.0)","imageSourceUrl":"https://commons.wikimedia.org/wiki/File:India_Gate_-_Delhi_(37282946605).jpg"},{"subject":"Indian police","keywords":["accident","arrest","crime","indian","murder","police","theft"],"sections":["India"],"imageUrl":"https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1e/The_President%2C_Shri_Ram_Nath_Kovind_with_the_Probationers_of_70_RR_%282017_Batch%29_of_the_Indian_Police_Service_from_Sardar_Vallabhbhai_Patel_National_Police_Academy%2C_at_Rashtrapati_Bhavan%2C_in_New_Delhi_on_October_12%2C_2018_%281%29.JPG/1280px-thumbnail.jpg","imageCredit":"President's Secretariat / Wikimedia Commons (GODL-India)","imageSourceUrl":"https://commons.wikimedia.org/wiki/File:The_President,_Shri_Ram_Nath_Kovind_with_the_Probationers_of_70_RR_(2017_Batch)_of_the_Indian_Police_Service_from_Sardar_Vallabhbhai_Patel_National_Police_Academy,_at_Rashtrapati_Bhavan,_in_New_Delhi_on_October_12,_2018_(1).JPG"},{"subject":"Indian railway train","keywords":["indian","rail","railway","station","train"],"sections":["India"],"imageUrl":"https://upload.wikimedia.org/wikipedia/commons/5/5a/Vande_Bharat_Express_around_Mumbai.jpg","imageCredit":"Harshul12345 / Wikimedia Commons (CC BY-SA 4.0)","imageSourceUrl":"https://commons.wikimedia.org/wiki/File:Vande_Bharat_Express_around_Mumbai.jpg"},{"subject":"Monsoon rain india","keywords":["cold","cyclone","flood","india","monsoon","rain","storm","wave","weather"],"sections":["India"],"imageUrl":"https://upload.wikimedia.org/wikipedia/commons/2/2d/Monsoon_clouds_near_Nagercoil.jpg","imageCredit":"w:user:PlaneMad / Wikimedia Commons (CC BY-SA 3.0)","imageSourceUrl":"https://commons.wikimedia.org/wiki/File:Monsoon_clouds_near_Nagercoil.jpg"},{"subject":"Mumbai skyline","keywords":["city","mumbai","skyline"],"sections":["India"],"imageUrl":"https://thumb.wikimedia.org/wikipedia/commons/thumb/1/14/Mumbai_Skyline_at_Night.jpg/1280px-Mumbai_Skyline_at_Night.jpg","imageCredit":"Cididity Hat / Wikimedia Commons (CC BY-SA 3.0)","imageSourceUrl":"https://commons.wikimedia.org/wiki/File:Mumbai_Skyline_at_Night.jpg"},{"subject":"Parliament india","keywords":["bill","india","lok","minister","mp","parliament","rajya","sabha","sansad"],"sections":["India"],"imageUrl":"https://thumb.wikimedia.org/wikipedia/commons/thumb/6/65/Parliament_of_India_in_New_Delhi_08.jpg/1280px-Parliament_of_India_in_New_Delhi_08.jpg","imageCredit":"Pinakpani / Wikimedia Commons (CC BY-SA 4.0)","imageSourceUrl":"https://commons.wikimedia.org/wiki/File:Parliament_of_India_in_New_Delhi_08.jpg"},{"subject":"Supreme court india","keywords":["bail","court","india","judge","supreme","trial","verdict"],"sections":["India"],"imageUrl":"https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7b/Supreme_Court_of_India_01.jpg/1280px-Supreme_Court_of_India_01.jpg","imageCredit":"Subhashish Panigrahi / Wikimedia Commons (CC BY-SA 4.0)","imageSourceUrl":"https://commons.wikimedia.org/wiki/File:Supreme_Court_of_India_01.jpg"},{"subject":"Temple india","keywords":["india","mahakaleshwar","mandir","temple","ujjain"],"sections":["India"],"imageUrl":"https://thumb.wikimedia.org/wikipedia/commons/thumb/d/dd/Brihadisvara_Temple_during_Maha_Shivaratri-WUS03611_%28edit%29.jpg/1280px-Brihadisvara_Temple_during_Maha_Shivaratri-WUS03611_%28edit%29.jpg","imageCredit":"Original: Rainer Halama Derivative work: UnpetitproleX / Wikimedia Commons (CC BY-SA 4.0)","imageSourceUrl":"https://commons.wikimedia.org/wiki/File:Brihadisvara_Temple_during_Maha_Shivaratri-WUS03611_(edit).jpg"},{"subject":"Bhopal lake","keywords":["bhopal","lake"],"sections":["Madhya Pradesh"],"imageUrl":"https://thumb.wikimedia.org/wikipedia/commons/thumb/c/ca/Upper_Lake%2C_Bhopal%2C_M.P.jpg/1280px-Upper_Lake%2C_Bhopal%2C_M.P.jpg","imageCredit":"Sgbot321 / Wikimedia Commons (CC BY-SA 4.0)","imageSourceUrl":"https://commons.wikimedia.org/wiki/File:Upper_Lake,_Bhopal,_M.P.jpg"},{"subject":"Gwalior fort","keywords":["fort","gwalior"],"sections":["Madhya Pradesh"],"imageUrl":"https://thumb.wikimedia.org/wikipedia/commons/thumb/1/15/Gwalior_Fort_front.jpg/1280px-Gwalior_Fort_front.jpg","imageCredit":"Anuppyr007 / Wikimedia Commons (CC BY-SA 4.0)","imageSourceUrl":"https://commons.wikimedia.org/wiki/File:Gwalior_Fort_front.jpg"},{"subject":"Indore rajwada","keywords":["indore","rajwada"],"sections":["Madhya Pradesh"],"imageUrl":"https://thumb.wikimedia.org/wikipedia/commons/thumb/5/52/Rajwada_Palace%2C_Indore.jpg/1280px-Rajwada_Palace%2C_Indore.jpg","imageCredit":"Bernard Gagnon / Wikimedia Commons (CC BY-SA 3.0)","imageSourceUrl":"https://commons.wikimedia.org/wiki/File:Rajwada_Palace,_Indore.jpg"},{"subject":"Jabalpur marble rocks","keywords":["jabalpur","marble","rocks"],"sections":["Madhya Pradesh"],"imageUrl":"https://upload.wikimedia.org/wikipedia/commons/9/9b/Marble_Rocks_Bhedaghat_%2C_Jabalpur.jpg","imageCredit":"Archies2804 / Wikimedia Commons (CC BY-SA 4.0)","imageSourceUrl":"https://commons.wikimedia.org/wiki/File:Marble_Rocks_Bhedaghat_,_Jabalpur.jpg"},{"subject":"Khajuraho temple","keywords":["khajuraho","mahakaleshwar","mandir","temple","ujjain"],"sections":["Madhya Pradesh"],"imageUrl":"https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e7/1_Khajuraho.jpg/1280px-1_Khajuraho.jpg","imageCredit":"PLBechly / Wikimedia Commons (CC BY-SA 4.0)","imageSourceUrl":"https://commons.wikimedia.org/wiki/File:1_Khajuraho.jpg"},{"subject":"Madhya pradesh forest tiger","keywords":["elephant","forest","madhya","pradesh","tiger","wildlife"],"sections":["Madhya Pradesh"],"imageUrl":"https://thumb.wikimedia.org/wikipedia/commons/thumb/8/86/Tigress_in_Bandhavgarh_NP.jpg/1280px-Tigress_in_Bandhavgarh_NP.jpg","imageCredit":"This Image was created by User:Archith . If you would like to use the image plea / Wikimedia Commons (CC BY-SA 3.0)","imageSourceUrl":"https://commons.wikimedia.org/wiki/File:Tigress_in_Bandhavgarh_NP.jpg"},{"subject":"Ujjain mahakaleshwar temple","keywords":["mahakaleshwar","mandir","temple","ujjain"],"sections":["Madhya Pradesh"],"imageUrl":"https://thumb.wikimedia.org/wikipedia/commons/thumb/7/75/Mahakaleshwar_Temple%2C_Ujjain.jpg/1280px-Mahakaleshwar_Temple%2C_Ujjain.jpg","imageCredit":"Ashverse / Wikimedia Commons (CC BY-SA 4.0)","imageSourceUrl":"https://commons.wikimedia.org/wiki/File:Mahakaleshwar_Temple,_Ujjain.jpg"},{"subject":"Chief minister india office","keywords":["chief","india","minister","office"],"sections":["Politics"],"imageUrl":"https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a7/Delhi_India_Government.jpg/1280px-Delhi_India_Government.jpg","imageCredit":"Laurie Jones aka ljonesimages on Flickr / Wikimedia Commons (CC BY-SA 2.0)","imageSourceUrl":"https://commons.wikimedia.org/wiki/File:Delhi_India_Government.jpg"},{"subject":"Lok sabha chamber","keywords":["chamber","lok","sabha"],"sections":["Politics"],"imageUrl":"https://thumb.wikimedia.org/wikipedia/commons/thumb/d/db/View_of_Lok_Sabha_chamber_in_the_New_Parliament_building%2C_New_Delhi.jpg/1280px-View_of_Lok_Sabha_chamber_in_the_New_Parliament_building%2C_New_Delhi.jpg","imageCredit":"Ministry of Parliamentary Affairs / Wikimedia Commons (GODL-India)","imageSourceUrl":"https://commons.wikimedia.org/wiki/File:View_of_Lok_Sabha_chamber_in_the_New_Parliament_building,_New_Delhi.jpg"},{"subject":"Rajya sabha","keywords":["rajya","sabha"],"sections":["Politics"],"imageUrl":"https://upload.wikimedia.org/wikipedia/commons/8/8c/New_Rajya_Sabha_chamber_in_the_New_Parliament_building.jpg","imageCredit":"Ministry of Parliamentary Affairs / Wikimedia Commons (GODL-India)","imageSourceUrl":"https://commons.wikimedia.org/wiki/File:New_Rajya_Sabha_chamber_in_the_New_Parliament_building.jpg"},{"subject":"Voting booth india","keywords":["booth","india","voting"],"sections":["Politics"],"imageUrl":"https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e5/Privacy_Shields_-_Voting_Booth_used_in_India_01.jpg/1280px-Privacy_Shields_-_Voting_Booth_used_in_India_01.jpg","imageCredit":"Suyash Dwivedi / Wikimedia Commons (CC BY-SA 4.0)","imageSourceUrl":"https://commons.wikimedia.org/wiki/File:Privacy_Shields_-_Voting_Booth_used_in_India_01.jpg"},{"subject":"Australia sydney","keywords":["australia","sydney"],"sections":["World"],"imageUrl":"https://thumb.wikimedia.org/wikipedia/commons/thumb/5/53/Sydney_Opera_House_and_Harbour_Bridge_Dusk_%282%29_2019-06-21.jpg/1280px-Sydney_Opera_House_and_Harbour_Bridge_Dusk_%282%29_2019-06-21.jpg","imageCredit":"Benh LIEU SONG ( Flickr ) / Wikimedia Commons (CC BY-SA 4.0)","imageSourceUrl":"https://commons.wikimedia.org/wiki/File:Sydney_Opera_House_and_Harbour_Bridge_Dusk_(2)_2019-06-21.jpg"},{"subject":"China beijing","keywords":["beijing","china"],"sections":["World"],"imageUrl":"https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2d/Skyline_of_Beijing_CBD_with_B-5906_approaching_%2820211016171955%29_%281%29.jpg/1280px-Skyline_of_Beijing_CBD_with_B-5906_approaching_%2820211016171955%29_%281%29.jpg","imageCredit":"N509FZ / Wikimedia Commons (CC BY 4.0)","imageSourceUrl":"https://commons.wikimedia.org/wiki/File:Skyline_of_Beijing_CBD_with_B-5906_approaching_(20211016171955)_(1).jpg"},{"subject":"European union brussels","keywords":["brussels","european","union"],"sections":["World"],"imageUrl":"https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d2/Belgique_-_Bruxelles_-_Schuman_-_Berlaymont_-_01.jpg/1280px-Belgique_-_Bruxelles_-_Schuman_-_Berlaymont_-_01.jpg","imageCredit":"EmDee / Wikimedia Commons (CC BY-SA 4.0)","imageSourceUrl":"https://commons.wikimedia.org/wiki/File:Belgique_-_Bruxelles_-_Schuman_-_Berlaymont_-_01.jpg"},{"subject":"Israel jerusalem","keywords":["israel","jerusalem"],"sections":["World"],"imageUrl":"https://thumb.wikimedia.org/wikipedia/commons/thumb/8/86/Dome_of_the_Rock_seen_from_the_Mount_of_Olives_%2812395649153%29_%28cropped%29.jpg/1280px-Dome_of_the_Rock_seen_from_the_Mount_of_Olives_%2812395649153%29_%28cropped%29.jpg","imageCredit":"askii / Wikimedia Commons (CC BY-SA 2.0)","imageSourceUrl":"https://commons.wikimedia.org/wiki/File:Dome_of_the_Rock_seen_from_the_Mount_of_Olives_(12395649153)_(cropped).jpg"},{"subject":"Japan tokyo","keywords":["japan","tokyo"],"sections":["World"],"imageUrl":"https://thumb.wikimedia.org/wikipedia/commons/thumb/3/35/Minato_City%2C_Tokyo%2C_Japan.jpg/1280px-Minato_City%2C_Tokyo%2C_Japan.jpg","imageCredit":"David Kernan / Wikimedia Commons (CC BY 4.0)","imageSourceUrl":"https://commons.wikimedia.org/wiki/File:Minato_City,_Tokyo,_Japan.jpg"},{"subject":"London parliament","keywords":["bill","lok","london","minister","mp","parliament","rajya","sabha","sansad"],"sections":["World"],"imageUrl":"https://thumb.wikimedia.org/wikipedia/commons/thumb/d/db/Palace_of_Westminster_as_seen_from_Westminster_Bridge.jpg/1280px-Palace_of_Westminster_as_seen_from_Westminster_Bridge.jpg","imageCredit":"ThatsTheBoss / Wikimedia Commons (CC0)","imageSourceUrl":"https://commons.wikimedia.org/wiki/File:Palace_of_Westminster_as_seen_from_Westminster_Bridge.jpg"},{"subject":"Russia moscow kremlin","keywords":["kremlin","moscow","russia"],"sections":["World"],"imageUrl":"https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b4/Russia-2007-Moscow-Kremlin_Senate_at_night.jpg/1280px-Russia-2007-Moscow-Kremlin_Senate_at_night.jpg","imageCredit":"Godot13 / Wikimedia Commons (CC BY-SA 4.0)","imageSourceUrl":"https://commons.wikimedia.org/wiki/File:Russia-2007-Moscow-Kremlin_Senate_at_night.jpg"},{"subject":"Ukraine kyiv","keywords":["kyiv","ukraine"],"sections":["World"],"imageUrl":"https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1c/Venetian_channel_and_beach._View_from_the_Venetian_bridge._Kyiv%2C_Ukraine.jpg/1280px-Venetian_channel_and_beach._View_from_the_Venetian_bridge._Kyiv%2C_Ukraine.jpg","imageCredit":"Ввласенко / Wikimedia Commons (CC BY-SA 3.0)","imageSourceUrl":"https://commons.wikimedia.org/wiki/File:Venetian_channel_and_beach._View_from_the_Venetian_bridge._Kyiv,_Ukraine.jpg"},{"subject":"United nations headquarters","keywords":["headquarters","nations","united"],"sections":["World"],"imageUrl":"https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4c/Shore_of_the_East_River_with_Headquarters_of_the_United_Nations%2C_New_York_City%2C_20231005_1132_2230.jpg/1280px-Shore_of_the_East_River_with_Headquarters_of_the_United_Nations%2C_New_York_City%2C_20231005_1132_2230.jpg","imageCredit":"Jakub Hałun / Wikimedia Commons (CC BY 4.0)","imageSourceUrl":"https://commons.wikimedia.org/wiki/File:Shore_of_the_East_River_with_Headquarters_of_the_United_Nations,_New_York_City,_20231005_1132_2230.jpg"},{"subject":"White house washington","keywords":["house","washington","white"],"sections":["World"],"imageUrl":"https://thumb.wikimedia.org/wikipedia/commons/thumb/0/01/2026-10-12_White_House_from_the_Washington_Monument_11-26-22.jpg/1280px-2026-10-12_White_House_from_the_Washington_Monument_11-26-22.jpg","imageCredit":"G. Edward Johnson / Wikimedia Commons (CC BY 4.0)","imageSourceUrl":"https://commons.wikimedia.org/wiki/File:2026-10-12_White_House_from_the_Washington_Monument_11-26-22.jpg"},{"subject":"Bombay stock exchange","keywords":["bombay","bse","exchange","investors","market","nifty","sensex","shares","stock"],"sections":["Business"],"imageUrl":"https://thumb.wikimedia.org/wikipedia/commons/thumb/0/04/BSE_-_Bombay_Stock_Exchange_Building.jpg/1280px-BSE_-_Bombay_Stock_Exchange_Building.jpg","imageCredit":"Niyantha Shekhar / Wikimedia Commons (CC BY 2.0)","imageSourceUrl":"https://commons.wikimedia.org/wiki/File:BSE_-_Bombay_Stock_Exchange_Building.jpg"},{"subject":"Gold bars","keywords":["bars","bullion","gold","silver"],"sections":["Business"],"imageUrl":"https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b8/Gold_bars_from_Spanish_treasure_ships_on_display_at_the_Mel_Fisher_Museum%2C_Key_West%2C_Florida.jpg/1280px-Gold_bars_from_Spanish_treasure_ships_on_display_at_the_Mel_Fisher_Museum%2C_Key_West%2C_Florida.jpg","imageCredit":"OKJaguar / Wikimedia Commons (CC BY 4.0)","imageSourceUrl":"https://commons.wikimedia.org/wiki/File:Gold_bars_from_Spanish_treasure_ships_on_display_at_the_Mel_Fisher_Museum,_Key_West,_Florida.jpg"},{"subject":"Indian rupee currency","keywords":["currency","indian","inflation","rbi","rupee"],"sections":["Business"],"imageUrl":"https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b8/Banknote_of_india.png/1280px-Banknote_of_india.png","imageCredit":"Reserve Bank of India / Wikimedia Commons (GODL-India)","imageSourceUrl":"https://commons.wikimedia.org/wiki/File:Banknote_of_india.png"},{"subject":"Oil refinery","keywords":["crude","diesel","oil","petrol","refinery"],"sections":["Business"],"imageUrl":"https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f2/Altona_oil_refinery_2.jpg/1280px-Altona_oil_refinery_2.jpg","imageCredit":"Sgroey / Wikimedia Commons (CC BY-SA 4.0)","imageSourceUrl":"https://commons.wikimedia.org/wiki/File:Altona_oil_refinery_2.jpg"},{"subject":"Solar power plant india","keywords":["energy","india","plant","power","renewable","solar"],"sections":["Business"],"imageUrl":"https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4a/Solar_power_plant_at_Dhanas_Lake%2C_Chandigarh%2C_India_08.jpg/1280px-Solar_power_plant_at_Dhanas_Lake%2C_Chandigarh%2C_India_08.jpg","imageCredit":"Harvinder Chandigarh / Wikimedia Commons (CC BY-SA 4.0)","imageSourceUrl":"https://commons.wikimedia.org/wiki/File:Solar_power_plant_at_Dhanas_Lake,_Chandigarh,_India_08.jpg"},{"subject":"Startup office india","keywords":["business","company","india","office","startup"],"sections":["Business"],"imageUrl":"https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3e/UB_City_towers%2C_Bangalore_%282025%29.jpg/1280px-UB_City_towers%2C_Bangalore_%282025%29.jpg","imageCredit":"Gpkp / Wikimedia Commons (CC BY-SA 4.0)","imageSourceUrl":"https://commons.wikimedia.org/wiki/File:UB_City_towers,_Bangalore_(2025).jpg"},{"subject":"Artificial intelligence robot","keywords":["ai","artificial","chatbot","intelligence","robot"],"sections":["Technology"],"imageUrl":"https://thumb.wikimedia.org/wikipedia/commons/thumb/3/34/Valkyrie-robot-3.jpg/1280px-Valkyrie-robot-3.jpg","imageCredit":"NASA/Bill Stafford, James Blair, Regan Geeseman / Wikimedia Commons (Public domain)","imageSourceUrl":"https://commons.wikimedia.org/wiki/File:Valkyrie-robot-3.jpg"},{"subject":"Computer chip semiconductor","keywords":["chip","computer","semiconductor"],"sections":["Technology"],"imageUrl":"https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ee/EPROM_Microchip_SuperMacro.jpg/1280px-EPROM_Microchip_SuperMacro.jpg","imageCredit":"Zephyris / Wikimedia Commons (CC BY-SA 3.0)","imageSourceUrl":"https://commons.wikimedia.org/wiki/File:EPROM_Microchip_SuperMacro.jpg"},{"subject":"Data center servers","keywords":["center","cyber","data","hacking","servers"],"sections":["Technology"],"imageUrl":"https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5d/BalticServers_data_center.jpg/1280px-BalticServers_data_center.jpg","imageCredit":"BalticServers.com / Wikimedia Commons (CC BY-SA 3.0)","imageSourceUrl":"https://commons.wikimedia.org/wiki/File:BalticServers_data_center.jpg"},{"subject":"Electric vehicle charging","keywords":["automobile","car","charging","electric","ev","vehicle"],"sections":["Technology"],"imageUrl":"https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f4/Wittenburg_-_Supercharger_-_2021.jpg/1280px-Wittenburg_-_Supercharger_-_2021.jpg","imageCredit":"Avda / Wikimedia Commons (CC BY-SA 3.0)","imageSourceUrl":"https://commons.wikimedia.org/wiki/File:Wittenburg_-_Supercharger_-_2021.jpg"},{"subject":"Satellite","keywords":["satellite"],"sections":["Technology"],"imageUrl":"https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7e/Iridium_satellite.jpg/1280px-Iridium_satellite.jpg","imageCredit":"Flickr user ideonexus / Wikimedia Commons (CC BY-SA 2.0)","imageSourceUrl":"https://commons.wikimedia.org/wiki/File:Iridium_satellite.jpg"},{"subject":"Smartphone","keywords":["app","mobile","phone","smartphone"],"sections":["Technology"],"imageUrl":"https://upload.wikimedia.org/wikipedia/commons/5/57/Smartphone_Use.jpg","imageCredit":"Océanos y dados / Wikimedia Commons (CC0)","imageSourceUrl":"https://commons.wikimedia.org/wiki/File:Smartphone_Use.jpg"},{"subject":"Badminton","keywords":["badminton"],"sections":["Sports"],"imageUrl":"https://thumb.wikimedia.org/wikipedia/commons/thumb/f/fd/Olympics_2012_Mixed_Doubles_Final.jpg/1280px-Olympics_2012_Mixed_Doubles_Final.jpg","imageCredit":"Peter / Wikimedia Commons (CC BY-SA 2.0)","imageSourceUrl":"https://commons.wikimedia.org/wiki/File:Olympics_2012_Mixed_Doubles_Final.jpg"},{"subject":"Cricket bat ball","keywords":["ball","bat","batsman","century","cricket","ipl","odi","wicket"],"sections":["Sports"],"imageUrl":"https://upload.wikimedia.org/wikipedia/commons/7/7a/Pollock_to_Hussey.jpg","imageCredit":"Prescott Pym on Flickr / Wikimedia Commons (CC BY 2.0)","imageSourceUrl":"https://commons.wikimedia.org/wiki/File:Pollock_to_Hussey.jpg"},{"subject":"Cricket stadium india","keywords":["batsman","century","cricket","india","ipl","odi","stadium","wicket"],"sections":["Sports"],"imageUrl":"https://thumb.wikimedia.org/wikipedia/commons/thumb/c/cb/Narendra_Modi_Stadium_view_from_the_gallery.jpg/1280px-Narendra_Modi_Stadium_view_from_the_gallery.jpg","imageCredit":"A Cricket Premi / Wikimedia Commons (CC BY-SA 4.0)","imageSourceUrl":"https://commons.wikimedia.org/wiki/File:Narendra_Modi_Stadium_view_from_the_gallery.jpg"},{"subject":"Football stadium","keywords":["fifa","football","soccer","stadium"],"sections":["Sports"],"imageUrl":"https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d2/London_Wembley.jpg/1280px-London_Wembley.jpg","imageCredit":"Arne Müseler / Wikimedia Commons (CC BY-SA 3.0 de)","imageSourceUrl":"https://commons.wikimedia.org/wiki/File:London_Wembley.jpg"},{"subject":"Kabaddi","keywords":["kabaddi"],"sections":["Sports"],"imageUrl":"https://thumb.wikimedia.org/wikipedia/commons/thumb/2/22/Kabaddi_match.jpg/1280px-Kabaddi_match.jpg","imageCredit":"Sumathiraju / Wikimedia Commons (CC BY-SA 4.0)","imageSourceUrl":"https://commons.wikimedia.org/wiki/File:Kabaddi_match.jpg"},{"subject":"Olympic athletics track","keywords":["athletics","olympic","track"],"sections":["Sports"],"imageUrl":"https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5e/Beijing_Birds_Nest_Olympics_track_.jpg/1280px-Beijing_Birds_Nest_Olympics_track_.jpg","imageCredit":"Tom Nguyen / Wikimedia Commons (CC BY 2.0)","imageSourceUrl":"https://commons.wikimedia.org/wiki/File:Beijing_Birds_Nest_Olympics_track_.jpg"},{"subject":"Tennis court","keywords":["bail","court","judge","tennis","trial","verdict"],"sections":["Sports"],"imageUrl":"https://thumb.wikimedia.org/wikipedia/commons/thumb/6/68/P%C3%B6rtschach_Johannes-Brahms-Promenade_Werzer-Tennis-Arena_27052017_8932.jpg/1280px-P%C3%B6rtschach_Johannes-Brahms-Promenade_Werzer-Tennis-Arena_27052017_8932.jpg","imageCredit":"Johann Jaritz / Wikimedia Commons (CC BY-SA 4.0)","imageSourceUrl":"https://commons.wikimedia.org/wiki/File:P%C3%B6rtschach_Johannes-Brahms-Promenade_Werzer-Tennis-Arena_27052017_8932.jpg"},{"subject":"Bollywood mumbai film city","keywords":["actor","actress","bollywood","cinema","city","film","movie","mumbai","screening"],"sections":["Entertainment"],"imageUrl":"https://upload.wikimedia.org/wikipedia/commons/e/e1/Film_City.jpg","imageCredit":"That Girl Over There / Wikimedia Commons (CC BY-SA 2.0)","imageSourceUrl":"https://commons.wikimedia.org/wiki/File:Film_City.jpg"},{"subject":"Concert stage singer","keywords":["concert","music","singer","stage"],"sections":["Entertainment"],"imageUrl":"https://thumb.wikimedia.org/wikipedia/commons/thumb/8/82/JP_Okinawa_%E5%90%8D%E8%AD%B7_%E6%AB%BB%E8%8A%B1%E7%A5%AD_stage_concert_song_male_singer_February_2026_N13P_01.jpg/1280px-JP_Okinawa_%E5%90%8D%E8%AD%B7_%E6%AB%BB%E8%8A%B1%E7%A5%AD_stage_concert_song_male_singer_February_2026_N13P_01.jpg","imageCredit":"NORTLAUKAU 26088 JP / Wikimedia Commons (CC0)","imageSourceUrl":"https://commons.wikimedia.org/wiki/File:JP_Okinawa_%E5%90%8D%E8%AD%B7_%E6%AB%BB%E8%8A%B1%E7%A5%AD_stage_concert_song_male_singer_February_2026_N13P_01.jpg"},{"subject":"Film camera shooting","keywords":["actor","actress","bollywood","camera","cinema","film","movie","screening","shooting"],"sections":["Entertainment"],"imageUrl":"https://thumb.wikimedia.org/wikipedia/commons/thumb/4/41/IMAX_camera_1.jpg/1280px-IMAX_camera_1.jpg","imageCredit":"Unknown author / Wikimedia Commons (CC BY 2.5)","imageSourceUrl":"https://commons.wikimedia.org/wiki/File:IMAX_camera_1.jpg"},{"subject":"Television studio","keywords":["show","studio","television","tv"],"sections":["Entertainment"],"imageUrl":"https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1e/Dornbirn-ORF_Vorarlberg-Television_studio-recording_studio-13ASD.jpg/1280px-Dornbirn-ORF_Vorarlberg-Television_studio-recording_studio-13ASD.jpg","imageCredit":"Asurnipal / Wikimedia Commons (CC BY-SA 4.0)","imageSourceUrl":"https://commons.wikimedia.org/wiki/File:Dornbirn-ORF_Vorarlberg-Television_studio-recording_studio-13ASD.jpg"},{"subject":"Public debate microphone","keywords":["debate","microphone","public","rally","speech"],"sections":["Opinion"],"imageUrl":"https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0c/Shure_mikrofon_55S.jpg/1280px-Shure_mikrofon_55S.jpg","imageCredit":"Holger.Ellgaard / Wikimedia Commons (CC BY-SA 3.0)","imageSourceUrl":"https://commons.wikimedia.org/wiki/File:Shure_mikrofon_55S.jpg"},{"subject":"Typewriter writing","keywords":["typewriter","writing"],"sections":["Opinion"],"imageUrl":"https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b7/MEK_II-371.jpg/1280px-MEK_II-371.jpg","imageCredit":"GodeNehler / Wikimedia Commons (CC BY-SA 4.0)","imageSourceUrl":"https://commons.wikimedia.org/wiki/File:MEK_II-371.jpg"}];

  var PHOTO_STOP = {};
  ("the a an and or of to in on for with as at by from after over under " +
   "is are was were be been it its this that will would says said say " +
   "new latest live updates update report reports india indian").split(" ")
    .forEach(function (w) { PHOTO_STOP[w] = true; });

  function photoKeywords(story) {
    // Weighted keyword map: headline 4, tags 4, summary 2, body 1.
    var weights = {};
    function add(text, weight) {
      String(text || "").toLowerCase().replace(/[^a-z0-9 ]/g, " ")
        .split(/\s+/).forEach(function (w) {
          if (w.length < 3 || PHOTO_STOP[w] || /^\d+$/.test(w)) return;
          weights[w] = Math.max(weights[w] || 0, weight);
        });
    }
    add(story.headline, 4);
    add((story.tags || []).join(" "), 4);
    add(story.summary, 2);
    add(normalizeBody(story.body).map(function (i) {
      return i.h != null ? i.h : (i.p || "");
    }).join(" ").slice(0, 4000), 1);
    // Proper-name phrases from the headline match multi-word subjects.
    var phrases = String(story.headline || "")
      .match(/\b[A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,3}\b/g) || [];
    return { weights: weights,
      phrases: phrases.map(function (p) { return p.toLowerCase(); }) };
  }

  function slugHash(s) {
    var h = 0, str = String(s || "");
    for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
    return h;
  }

  function photoCandidates() {
    var pool = PHOTO_POOL.slice();
    stories.forEach(function (donor) {
      if (!donor.imageUrl) return;
      pool.push({
        subject: (donor.imageCaption || donor.headline || "").replace(/^File photo:\s*/i, "").split(". Representative")[0],
        keywords: DONOR_KEYWORDS[donor.slug] || [],
        sections: [donor.category],
        imageUrl: donor.imageUrl,
        imageCredit: donor.imageCredit || "Wikimedia Commons",
        imageSourceUrl: donor.imageSourceUrl || ""
      });
    });
    return pool;
  }

  /* Per-render registry: beginPhotoRender() is called by each page
     renderer before painting, so one page never shows the same fallback
     image twice while alternatives remain. bySlug keeps the photo and
     its caption consistent across repeated calls for one story. */
  var photoSession = { used: {}, bySlug: {} };
  function beginPhotoRender() { photoSession = { used: {}, bySlug: {} }; }

  function pickFallbackPhoto(story) {
    var kw = photoKeywords(story);
    var hash = slugHash(story.slug || story.headline);
    var scored = photoCandidates().map(function (photo, idx) {
      var score = 0;
      (photo.keywords || []).forEach(function (k) {
        var phrase = String(k).toLowerCase();
        if (kw.phrases.indexOf(phrase) !== -1) score += 12;
        phrase.split(/\s+/).forEach(function (w) {
          if (kw.weights[w]) score += kw.weights[w];
        });
      });
      if ((photo.sections || []).indexOf(story.category) !== -1) score += 1.5;
      // Deterministic per-story jitter (<1) spreads equal-scoring
      // stories across different photos instead of one repeat winner.
      score += ((hash + idx * 2654435761) % 1000) / 1000;
      return { photo: photo, score: score };
    }).sort(function (a, b) { return b.score - a.score; });
    for (var i = 0; i < scored.length; i++) {
      if (!photoSession.used[scored[i].photo.imageUrl]) return scored[i].photo;
    }
    return scored.length ? scored[0].photo : null;
  }

  function withPhotoFallback(story) {
    if (!story) return story;
    var key = story.slug || story.id || story.headline;
    if (key && photoSession.bySlug[key]) return photoSession.bySlug[key];
    var resolved;
    if (story.imageUrl) {
      resolved = story;
    } else {
      var own = stories.filter(function (x) { return x.slug === story.slug; })[0];
      if (own && own.imageUrl && !photoSession.used[own.imageUrl]) {
        resolved = Object.assign({}, story, { imageUrl: own.imageUrl,
          imageCaption: own.imageCaption, imageCredit: own.imageCredit,
          imageSourceUrl: own.imageSourceUrl });
      } else {
        var photo = pickFallbackPhoto(story);
        resolved = photo ? Object.assign({}, story, {
          imageUrl: photo.imageUrl,
          imageCaption: "File photo: " + photo.subject +
            ". Representative image, not from the event reported. Credit: " +
            (photo.imageCredit || "Wikimedia Commons"),
          imageCredit: photo.imageCredit,
          imageSourceUrl: photo.imageSourceUrl || ""
        }) : story;
      }
    }
    if (resolved.imageUrl) photoSession.used[resolved.imageUrl] = true;
    if (key) photoSession.bySlug[key] = resolved;
    return resolved;
  }

  /* Story photo (editor decision 2026-12-21): render the story's image
     wherever one exists — the editor's own uploaded photo (Supabase
     story-images bucket, stored in image_url, so it naturally takes
     precedence), a pipeline-attached free-licensed Wikimedia Commons
     file photo (credited in imageCaption), or a static licensed photo.
     DB stories with no image_url get a keyword-matched licensed donor /
     neutral section file photo via withPhotoFallback. Only http(s) and
     site-relative URLs render; anything else stays text-only. */
  function storyPhoto(story) {
    if (!story) return "";
    var s = story.imageUrl ? story : withPhotoFallback(story);
    var url = String((s && s.imageUrl) || "").trim();
    if (!/^(https?:\/\/|assets\/)/i.test(url)) return "";
    return url;
  }
  function storyPhotoCaption(story) {
    if (!story) return "";
    var s = story.imageUrl ? story : withPhotoFallback(story);
    if (!storyPhoto(s)) return "";
    return s.imageCaption ||
      (s.imageCredit ? "Credit: " + s.imageCredit : "");
  }
  // Back-compat alias (older callers/tests).
  function dbPhoto(story) { return storyPhoto(story); }

  function fetchDbStories() {
    var sb = supabase();
    if (!sb) return Promise.resolve([]);
    return sb.from("stories").select("*")
      .order("published_at", { ascending: false })
      .then(function (res) {
        if (res.error || !Array.isArray(res.data)) return [];
        return res.data.map(rowToStory);
      })
      .catch(function () { return []; });
  }

  function fetchDbStory(slug) {
    var sb = supabase();
    if (!sb || !slug) return Promise.resolve(null);
    return sb.from("stories").select("*").eq("slug", slug).maybeSingle()
      .then(function (res) {
        if (res.error || !res.data) return null;
        return rowToStory(res.data);
      })
      .catch(function () { return null; });
  }

  /* ---- Same-event de-duplication ----
     The same event can exist twice: a static story and a database row
     under a variant slug (e.g. chinakuri-mine-blast-... vs
     chinakuri-mine-disaster), or two approved drafts of one event.
     Compare normalised headline/slug/tag tokens; near-identical token
     sets are the same event and only one copy survives — the database
     version first, then the newer one. */
  var STOPWORDS = {};
  ("the a an and or of to in on for with as at by from after over under " +
   "is are was were be been it its this that will would says said say " +
   "new latest live updates update report reports india indian").split(" ")
    .forEach(function (w) { STOPWORDS[w] = true; });

  function eventTokens(story) {
    var text = [story.headline || "", story.slug || story.id || "",
      (story.tags || []).join(" ")].join(" ").toLowerCase()
      .replace(/[^a-z0-9]+/g, " ");
    var set = {};
    text.split(" ").forEach(function (w) {
      if (!w || STOPWORDS[w]) return;
      if (w.length < 3 && !/^\d+$/.test(w)) return;
      set[w] = true;
    });
    return set;
  }

  function sameEvent(a, b) {
    if ((a.slug || a.id) === (b.slug || b.id)) return true;
    var ta = eventTokens(a), tb = eventTokens(b);
    var ka = Object.keys(ta), kb = Object.keys(tb);
    if (!ka.length || !kb.length) return false;
    var shared = ka.filter(function (w) { return tb[w]; });
    var ratio = shared.length / Math.min(ka.length, kb.length);
    // Distinctive shared tokens: long words or numbers (names, places).
    var distinctive = shared.filter(function (w) {
      return w.length >= 5 || /^\d+$/.test(w);
    }).length;
    return (shared.length >= 3 && ratio >= 0.38 && distinctive >= 2) ||
           (shared.length >= 2 && ratio >= 0.6);
  }

  function preferred(candidate, kept) {
    if (!!candidate.fromDb !== !!kept.fromDb) return !!candidate.fromDb;
    var ct = Date.parse(candidate.publishedAt || "") || 0;
    var kt = Date.parse(kept.publishedAt || "") || 0;
    if (ct !== kt) return ct > kt;
    return (candidate.body || []).length > (kept.body || []).length;
  }

  function dedupeStories(list) {
    var kept = [];
    (list || []).forEach(function (story) {
      for (var i = 0; i < kept.length; i++) {
        if (sameEvent(kept[i], story)) {
          if (preferred(story, kept[i])) kept[i] = story;
          return;
        }
      }
      kept.push(story);
    });
    return kept;
  }

  /* Merge database stories over the static front page: stories that only
     exist in the database (newly approved) come first, newest first;
     static stories keep their editorial order but take the database
     version when the slug exists in both (database wins). Same-event
     duplicates under variant slugs are collapsed to one copy. */
  function mergeStories(dbStories) {
    var bySlug = {};
    (dbStories || []).forEach(function (s) { bySlug[s.slug] = s; });
    var staticSlugs = {};
    stories.forEach(function (s) { staticSlugs[s.slug] = true; });
    var fresh = (dbStories || []).filter(function (s) { return !staticSlugs[s.slug]; })
      .map(function (s) { return Object.assign({}, s, { body: normalizeBody(s.body) }); });
    var merged = stories.map(function (s) {
      var db = bySlug[s.slug];
      if (!db) return Object.assign({}, s, { body: normalizeBody(s.body) });
      return Object.assign({}, db, { body: normalizeBody(db.body) });
    });
    var all = dedupeStories(fresh.concat(merged));
    var freshSlugs = {};
    fresh.forEach(function (s) { freshSlugs[s.slug] = true; });
    return {
      all: all,
      fresh: all.filter(function (s) { return freshSlugs[s.slug]; })
    };
  }

  function findStaticStory(id) {
    for (var i = 0; i < stories.length; i++) {
      if (stories[i].id === id || stories[i].slug === id) {
        return Object.assign({}, stories[i], { body: normalizeBody(stories[i].body) });
      }
    }
    return null;
  }


  var SECTIONS = ["India", "Madhya Pradesh", "Politics", "World", "Business", "Technology", "Sports", "Entertainment", "Opinion"];

  function bodyText(story) {
    return normalizeBody(story && story.body).map(function (item) {
      return item.h != null ? item.h : (item.p || "");
    }).join(" ");
  }

  /* Client-side search over headline/summary/tags/body. Every query term
     must match somewhere; headline and tag hits rank highest, then
     summary, then body; ties break newest first. */
  function searchStories(list, query) {
    var terms = String(query || "").toLowerCase().split(/[^a-z0-9]+/)
      .filter(function (t) { return t.length >= 2; });
    if (!terms.length) return [];
    var scored = [];
    (list || []).forEach(function (story) {
      var headline = String(story.headline || "").toLowerCase();
      var summary = String(story.summary || "").toLowerCase();
      var tags = (story.tags || []).join(" ").toLowerCase();
      var category = String(story.category || "").toLowerCase();
      var body = bodyText(story).toLowerCase();
      var score = 0;
      for (var i = 0; i < terms.length; i++) {
        var t = terms[i], hit = 0;
        if (headline.indexOf(t) !== -1) hit += 8;
        if (tags.indexOf(t) !== -1) hit += 5;
        if (category.indexOf(t) !== -1) hit += 3;
        if (summary.indexOf(t) !== -1) hit += 3;
        if (body.indexOf(t) !== -1) hit += 1;
        if (!hit) return;
        score += hit;
      }
      scored.push({ story: story, score: score });
    });
    scored.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      return (Date.parse(b.story.publishedAt || "") || 0) -
             (Date.parse(a.story.publishedAt || "") || 0);
    });
    return scored.map(function (x) { return x.story; });
  }

  function sectionStories(list, section) {
    var wanted = String(section || "").toLowerCase();
    return dedupeStories(list || [])
      .filter(function (s) { return String(s.category || "").toLowerCase() === wanted; })
      .sort(function (a, b) {
        return (Date.parse(b.publishedAt || "") || 0) -
               (Date.parse(a.publishedAt || "") || 0);
      });
  }

  function canonicalUrl(story) {
    return "https://www.thereports.co.in/article.html?id=" +
      encodeURIComponent(story.slug || story.id);
  }

  function shareUrls(story) {
    var url = canonicalUrl(story);
    var title = String(story.headline || "The Reports");
    return {
      url: url,
      title: title,
      whatsapp: "https://wa.me/?text=" + encodeURIComponent(title + " " + url),
      x: "https://twitter.com/intent/tweet?text=" + encodeURIComponent(title) +
         "&url=" + encodeURIComponent(url),
      facebook: "https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent(url)
    };
  }

  window.TheReports = {
    stories: stories,
    supabase: supabase,
    fetchDbStories: fetchDbStories,
    fetchDbStory: fetchDbStory,
    mergeStories: mergeStories,
    dedupeStories: dedupeStories,
    findStaticStory: findStaticStory,
    withPhotoFallback: withPhotoFallback,
    beginPhotoRender: beginPhotoRender,
    photoPoolSize: PHOTO_POOL.length,
    dbPhoto: dbPhoto,
    storyPhoto: storyPhoto,
    storyPhotoCaption: storyPhotoCaption,
    normalizeBody: normalizeBody,
    normalizeSources: normalizeSources,
    sections: SECTIONS,
    sectionBrands: {
      "India": { brand: "India Reports", tagline: "India ki khabrein — by The Reports" },
      "Madhya Pradesh": { brand: "MP Reports", tagline: "Madhya Pradesh ki khabrein — by The Reports" },
      "Politics": { brand: "Political Reports", tagline: "Politics ki khabrein — by The Reports" },
      "World": { brand: "World Reports", tagline: "News from around the world — by The Reports" },
      "Business": { brand: "Business Reports", tagline: "Business and markets, explained — by The Reports" },
      "Technology": { brand: "Tech Reports", tagline: "Technology news that matters — by The Reports" },
      "Sports": { brand: "Sports Reports", tagline: "Sports news, scores and stories — by The Reports" },
      "Entertainment": { brand: "Entertainment Reports", tagline: "Entertainment news and culture — by The Reports" },
      "Opinion": { brand: "Opinion Reports", tagline: "Vichaar aur vishleshan — by The Reports" }
    },
    searchStories: searchStories,
    sectionStories: sectionStories,
    canonicalUrl: canonicalUrl,
    shareUrls: shareUrls,
    esc: esc
  };
})();
