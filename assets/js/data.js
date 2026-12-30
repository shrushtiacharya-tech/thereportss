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
          "id": "mc-stan-bigg-boss-trophy-toilet-salman-remark",
          "category": "Entertainment",
          "headline": "MC Stan shares photo of Bigg Boss 16 trophy in toilet after Salman Khan's remark",
          "summary": "Rapper MC Stan has set social media abuzz after sharing a picture of his Bigg Boss 16 trophy placed inside a toilet commode, days after Salman Khan's comment about him at the Bigg Boss 20 grand finale.",
          "body": [
                "Rapper MC Stan has set social media abuzz after sharing a photograph of his Bigg Boss 16 trophy placed inside a toilet commode, a post that quickly went viral and drew thousands of reactions from fans and fellow artistes.",
                "The dramatic move comes shortly after the Bigg Boss 20 grand finale, where host Salman Khan, while praising winner Yung DSA, remarked, \"Tumne MC Stan ki toh waat laga di\" — suggesting the new winner had outdone the rapper's own Bigg Boss run.",
                "Soon after the finale, reports emerged that MC Stan had removed several posts and photographs related to his Bigg Boss 16 journey from his Instagram account, fuelling speculation among fans that he was distancing himself from the show.",
                "His latest post, showing the trophy inside a commode, has only added to that speculation, with many reading it as a direct reaction to Salman Khan's comment during the finale.",
                "MC Stan had won Bigg Boss 16 and built a massive following during his time on the reality show, with his victory becoming one of the most talked-about moments of that season.",
                "Neither MC Stan nor the makers of the show have issued an official statement on the post so far, even as the photograph continues to be widely shared and debated online.",
                "The episode has once again put the spotlight on the uneasy relationship between former contestants and the franchise, with fans divided over whether the gesture was a protest, a publicity move, or simply the rapper's way of closing a chapter."
          ],
          "author": "The Reports Desk",
          "publishedAt": "2026-12-23T02:10:00+05:30",
          "updatedAt": "2026-12-23T02:10:00+05:30",
          "sources": [
                {
                      "name": "CNN-News18",
                      "url": "https://www.instagram.com/p/DhQvAdVjJUT/"
                }
          ],
          "tags": [
                "MC Stan",
                "Bigg Boss",
                "Salman Khan",
                "Yung DSA",
                "Entertainment"
          ],
          "slug": "mc-stan-bigg-boss-trophy-toilet-salman-remark",
          "metaTitle": "MC Stan Puts Bigg Boss 16 Trophy in Toilet After Salman Khan's Remark | The Reports",
          "metaDescription": "MC Stan shared a photo of his Bigg Boss 16 trophy inside a toilet commode after Salman Khan's remark at the Bigg Boss 20 finale. Read the full story on The Reports."
    },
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
    },
    {
          "id": "best-phones-under-20000-india",
          "category": "Technology",
          "author": "The Reports Desk",
          "publishedAt": "2026-12-22T21:32:00+05:30",
          "headline": "5 Best Phones Under ₹20,000 in India (December 2026)",
          "summary": "Looking for the best phone under ₹20,000 in India? Compare POCO X7, vivo T4x, realme P3, Moto G85 and Samsung Galaxy M17 on camera, battery, display and price.",
          "body": [
                "Affiliate disclosure: This post contains affiliate links. If you buy through a link on this page, The Reports may earn a small commission at no extra cost to you. Prices were checked in December 2026 and can change; please confirm the final price before paying.",
                "Phone prices in India rose through 2026, so the under-₹20,000 segment is tighter than it used to be. These five phones still give you a good display, 5G, a usable camera and all-day battery without crossing the budget.",
                {
                      "h": "1. POCO X7 5G — Best Overall"
                },
                "Price: ₹17,999 approx. (8GB + 128GB)",
                {"img": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0c/Poco_X7_Phone.png/960px-Poco_X7_Phone.png", "alt": "POCO X7 5G", "caption": "POCO X7 5G — Photo: AbigailCav68, WTFPL, Wikimedia Commons"},
                {"buy": {"label": "🛒 Amazon par khareedein — POCO X7 5G", "url": "https://www.amazon.in/s?k=POCO+X7+5G&tag=thereports-21"}},
                "A 1.5K curved AMOLED display, 50MP camera with OIS, Dimensity 7300 Ultra chip, IP69 rating and 45W charging make this the most complete package here. - Pros: Best display in this list; OIS camera; strong performance - Cons: Software has some pre-installed apps; curved screen needs a good case - Who should buy: Anyone who wants one phone that does everything well.",
                {
                      "h": "2. vivo T4x 5G — Best Battery Balance"
                },
                "Price: ₹16,999 approx. (6GB + 128GB)",
                {"img": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d8/Vivo_X200_Pro_blue.png/960px-Vivo_X200_Pro_blue.png", "alt": "vivo T4x 5G", "caption": "vivo phone (representative) — Photo: X-SHLIED, CC BY 4.0, Wikimedia Commons"},
                {"buy": {"label": "🛒 Amazon par khareedein — vivo T4x 5G", "url": "https://www.amazon.in/s?k=vivo+T4x+5G&tag=thereports-21"}},
                "Built for long days: big battery, smooth everyday performance and vivo's reliable service network. - Pros: Excellent battery life; dependable performance; wide service support - Cons: Display is not AMOLED; camera is average in low light - Who should buy: Students and heavy users who charge once and forget.",
                {
                      "h": "3. realme P3 5G — Best for Gaming"
                },
                "Price: ₹15,999 approx. (6GB + 128GB)",
                {"img": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/db/Realme_14_Pro_Plus_back.jpg/960px-Realme_14_Pro_Plus_back.jpg", "alt": "realme P3 5G", "caption": "realme phone (representative) — Photo: Maksdroider, CC BY-SA 4.0, Wikimedia Commons"},
                {"buy": {"label": "🛒 Amazon par khareedein — realme P3 5G", "url": "https://www.amazon.in/s?k=realme+P3+5G&tag=thereports-21"}},
                "The most gaming performance for the money, with an AMOLED display at the lowest price in this list. - Pros: Strong chip for gaming; AMOLED screen; value pricing - Cons: Software updates are not the longest; design is plain - Who should buy: Gamers on a strict budget.",
                {
                      "h": "4. Moto G85 5G — Clean Software Pick"
                },
                "Price: ₹15,999 approx. (8GB + 128GB)",
                {"img": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0e/Motorola_Edge_50_Neo.jpg/960px-Motorola_Edge_50_Neo.jpg", "alt": "Moto G85 5G", "caption": "Motorola phone (representative) — Photo: Mannivu, CC BY-SA 4.0, Wikimedia Commons"},
                {"buy": {"label": "🛒 Amazon par khareedein — Moto G85 5G", "url": "https://www.amazon.in/s?k=Moto+G85+5G&tag=thereports-21"}},
                "Curved pOLED display, OIS camera and near-stock Android without bloatware. - Pros: Clean software; premium curved display; OIS camera - Cons: Slower charging than rivals; fewer service centres - Who should buy: People who hate ads and pre-installed apps in the software.",
                {
                      "h": "5. Samsung Galaxy M17 5G — Best for Parents & Updates"
                },
                "Price: ₹17,999–₹19,999 approx. (check variant)",
                {"img": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/18/Galaxy_M35_front.jpg/960px-Galaxy_M35_front.jpg", "alt": "Samsung Galaxy M17 5G", "caption": "Samsung Galaxy M series (representative) — Photo: Maksdroider, CC BY-SA 4.0, Wikimedia Commons"},
                {"buy": {"label": "🛒 Amazon par khareedein — Samsung Galaxy M17 5G", "url": "https://www.amazon.in/s?k=Samsung+Galaxy+M17+5G&tag=thereports-21"}},
                "Super AMOLED display, OIS camera and Samsung's long software-update promise, plus the widest service network in India. - Pros: 6 years of updates promised; Samsung service everywhere; good display - Cons: Base variant has less RAM; price varies by seller - Who should buy: Parents, and anyone keeping the phone for 4–5 years.",
                {
                      "h": "Conclusion"
                },
                "For most buyers, the POCO X7 5G is the best phone under ₹20,000 right now. Choose the vivo T4x for battery, realme P3 for gaming, Moto G85 for clean software, and Samsung Galaxy M17 for long updates and service support."
          ],
          "author": "The Reports Desk",
          "publishedAt": "2026-12-22T21:30:00+05:30",
          "updatedAt": "2026-12-22T21:30:00+05:30",
          "sources": [],
          "tags": [
                "Buying guide",
                "Opinion"
          ],
          "slug": "best-phones-under-20000-india"
    },
    {
          "id": "best-laptops-under-50000-india",
          "category": "Technology",
          "author": "The Reports Desk",
          "publishedAt": "2026-12-22T21:31:00+05:30",
          "headline": "Best Laptops Under ₹50,000 in India for Students & Office Work (December 2026)",
          "summary": "Compare the best laptops under ₹50,000 in India — Dell 15, Acer Aspire 3, ASUS Vivobook 15 and more — on processor, RAM, SSD, battery and price.",
          "body": [
                "Affiliate disclosure: This post contains affiliate links. If you buy through a link on this page, The Reports may earn a small commission at no extra cost to you. Prices were checked in December 2026 and can change; please confirm the final price and configuration before paying.",
                "Laptop prices rose sharply in 2026 as memory chips became expensive, so under ₹50,000 you must choose carefully. The rule is simple: at least 8GB RAM (16GB if possible), a 512GB SSD, and a Full HD screen. Avoid HD-screen and HDD models even if they look cheaper.",
                {
                      "h": "1. Dell 15 (Ryzen 5 7520U) — Best Overall"
                },
                "Price: ₹47,899 approx.",
                {"img": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f6/Dell_Inspiron_15_7000_%287559%29_%281%29.jpg/960px-Dell_Inspiron_15_7000_%287559%29_%281%29.jpg", "alt": "Dell 15 Ryzen 5", "caption": "Dell Inspiron 15 (representative) — Photo: NOAA National Severe Storms Laboratory, Public domain, Wikimedia Commons"},
                {"buy": {"label": "🛒 Amazon par khareedein — Dell 15 Ryzen 5", "url": "https://www.amazon.in/s?k=Dell+15+Ryzen+5&tag=thereports-21"}},
                "Ryzen 5 performance with a 120Hz screen — smooth for classes, coding, office work and entertainment. - Pros: Strong processor; 120Hz display; Dell service network - Cons: 8GB RAM on base model; plastic build - Who should buy: Most students and first-job buyers.",
                {
                      "h": "2. ASUS Vivobook 15 (Core i5-1334U, 16GB) — Best Performance"
                },
                "Price: ₹48,990 approx.",
                {"img": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/da/A_ASUS_VivoBook_on_the_desk.jpg/960px-A_ASUS_VivoBook_on_the_desk.jpg", "alt": "ASUS Vivobook 15 i5 16GB", "caption": "ASUS VivoBook (representative) — Photo: Tosdos0012, CC BY-SA 4.0, Wikimedia Commons"},
                {"buy": {"label": "🛒 Amazon par khareedein — ASUS Vivobook 15 i5 16GB", "url": "https://www.amazon.in/s?k=ASUS+Vivobook+15+i5+16GB&tag=thereports-21"}},
                "A 13th Gen Core i5 with 16GB RAM and 512GB SSD is the most future-proof combination in this budget. - Pros: 16GB RAM; powerful i5 chip; good for coding and multitasking - Cons: Price sits at the top of the budget; check seller and variant carefully - Who should buy: Engineering/CSE students and heavy multitaskers.",
                {
                      "h": "3. Acer Aspire 3 (Core i3-1305U) — Best Battery & Upgrades"
                },
                "Price: ₹46,380 approx.",
                {"img": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1d/Acer_Aspire_A515-51.jpg/960px-Acer_Aspire_A515-51.jpg", "alt": "Acer Aspire 3", "caption": "Acer Aspire (representative) — Photo: Woofstarcat, CC BY-SA 4.0, Wikimedia Commons"},
                {"buy": {"label": "🛒 Amazon par khareedein — Acer Aspire 3", "url": "https://www.amazon.in/s?k=Acer+Aspire+3&tag=thereports-21"}},
                "A 55Wh battery and RAM that can be upgraded later make this a practical long-term buy. - Pros: Long battery; RAM upgradable; Full HD screen; MS Office often included - Cons: Core i3 is slower than Ryzen 5/i5 rivals - Who should buy: Students who carry the laptop all day.",
                {
                      "h": "4. Acer TravelLite (16GB) — Best Lightweight"
                },
                "Price: ₹47,690 approx. (16GB variant)",
                {"img": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5a/Aspire_Lite_14_2025.jpg/960px-Aspire_Lite_14_2025.jpg", "alt": "Acer TravelLite 16GB", "caption": "Acer laptop (representative) — Photo: Rakoon, CC0, Wikimedia Commons"},
                {"buy": {"label": "🛒 Amazon par khareedein — Acer TravelLite 16GB", "url": "https://www.amazon.in/s?k=Acer+TravelLite+16GB&tag=thereports-21"}},
                "A 14-inch, roughly 1.34kg laptop with 16GB RAM — easy to carry daily. - Pros: Lightweight; 16GB RAM at this price; compact - Cons: Smaller screen; third-party seller pricing varies - Who should buy: Daily commuters and students with a full bag.",
                {
                      "h": "5. Acer Aspire Lite (Ryzen 3 5400U) — Most Owner Reviews"
                },
                "Price: ₹46,990 approx.",
                {"img": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/93/Acer_Aspire_Lite_16_laptop.jpg/960px-Acer_Aspire_Lite_16_laptop.jpg", "alt": "Acer Aspire Lite", "caption": "Acer Aspire Lite — Photo: Dy0ykidd, CC0, Wikimedia Commons"},
                {"buy": {"label": "🛒 Amazon par khareedein — Acer Aspire Lite", "url": "https://www.amazon.in/s?k=Acer+Aspire+Lite&tag=thereports-21"}},
                "A metal-bodied, well-reviewed everyday laptop with a 15.6-inch screen. - Pros: Metal build; big screen; thousands of owner ratings - Cons: Ryzen 3 is entry-level; not for heavy coding or gaming - Who should buy: School/college students with basic needs — classes, notes, browsing.",
                {
                      "h": "Conclusion"
                },
                "Buy the Dell 15 for the best balance, stretch to the ASUS Vivobook 15 if you need 16GB RAM for coding, and pick the Acer Aspire 3 if battery matters most. Whatever you choose, do not compromise on the SSD and Full HD screen."
          ],
          "author": "The Reports Desk",
          "publishedAt": "2026-12-22T21:30:00+05:30",
          "updatedAt": "2026-12-22T21:30:00+05:30",
          "sources": [],
          "tags": [
                "Buying guide",
                "Opinion"
          ],
          "slug": "best-laptops-under-50000-india"
    },
    {
          "id": "best-camera-phones-under-30000-india",
          "category": "Technology",
          "author": "The Reports Desk",
          "publishedAt": "2026-12-22T21:30:00+05:30",
          "headline": "Best Camera Phones Under ₹30,000 in India (December 2026)",
          "summary": "The best camera phones under ₹30,000 in India compared — Redmi Note 14 Pro+, Redmi Note 15, Nothing Phone (3a) Pro, POCO X7 Pro and realme 14 Pro.",
          "body": [
                "Affiliate disclosure: This post contains affiliate links. If you buy through a link on this page, The Reports may earn a small commission at no extra cost to you. Prices were checked in December 2026 and can change; please confirm the final price before paying.",
                "If photos and reels are your priority, megapixels alone do not matter. Look for OIS (optical image stabilisation) for sharp low-light shots, a real telephoto lens for portraits and zoom, and good video. These five phones deliver that under ₹30,000.",
                {
                      "h": "1. Redmi Note 14 Pro+ 5G — Best Camera Overall"
                },
                "Price: ₹27,345 approx. (128GB)",
                {"img": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/40/Redmi_Note_14_ProPlus.jpg/960px-Redmi_Note_14_ProPlus.jpg", "alt": "Redmi Note 14 Pro+ 5G", "caption": "Redmi Note 14 Pro+ 5G — Photo: Maksdroider, CC BY-SA 4.0, Wikimedia Commons"},
                {"buy": {"label": "🛒 Amazon par khareedein — Redmi Note 14 Pro+ 5G", "url": "https://www.amazon.in/s?k=Redmi+Note+14+Pro%2B+5G&tag=thereports-21"}},
                "The only phone here with a 2.5x telephoto, ultra-wide and 50MP OIS main camera together, plus IP68 and a 6,200mAh battery. - Pros: Real zoom lens; OIS; IP68; big battery - Cons: Heavy at about 210g; curved screen - Who should buy: Portrait and travel photographers.",
                {
                      "h": "2. Nothing Phone (3a) Pro — Best Zoom & Portraits"
                },
                "Price: ₹27,999 approx. (8GB + 128GB)",
                {"img": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/78/Nothing_Phone_%283a%29_Pro_20250628.jpg/960px-Nothing_Phone_%283a%29_Pro_20250628.jpg", "alt": "Nothing Phone 3a Pro", "caption": "Nothing Phone 3a Pro — Photo: Steven Sun, Public domain, Wikimedia Commons"},
                {"buy": {"label": "🛒 Amazon par khareedein — Nothing Phone 3a Pro", "url": "https://www.amazon.in/s?k=Nothing+Phone+3a+Pro&tag=thereports-21"}},
                "A 50MP periscope telephoto with 3x optical zoom and a 50MP selfie camera — rare at this price. - Pros: 3x periscope zoom; clean software; distinctive design - Cons: IP64 only; 45W charging is average - Who should buy: Creators who shoot portraits and selfies.",
                {
                      "h": "3. Redmi Note 15 5G — Most Detail, Lightest"
                },
                "Price: ₹28,999 approx. (8GB + 128GB)",
                {"img": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/90/REDMI_Note_15_and_REDMI_Note_15_5G_back.jpg/960px-REDMI_Note_15_and_REDMI_Note_15_5G_back.jpg", "alt": "Redmi Note 15 5G", "caption": "Redmi Note 15 5G — Photo: Maksdroider, CC BY-SA 4.0, Wikimedia Commons"},
                {"buy": {"label": "🛒 Amazon par khareedein — Redmi Note 15 5G", "url": "https://www.amazon.in/s?k=Redmi+Note+15+5G&tag=thereports-21"}},
                "A 108MP OIS main camera in a light 178g body with a curved AMOLED display. - Pros: High-detail photos; light and slim; 4K video - Cons: No telephoto; price has risen since launch - Who should buy: Daylight shooters who want a light phone.",
                {
                      "h": "4. POCO X7 Pro 5G — Best Camera + Performance"
                },
                "Price: ₹25,999 approx. (12GB + 256GB)",
                {"img": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/cb/Poco_M7_Pro_5G.jpg/960px-Poco_M7_Pro_5G.jpg", "alt": "POCO X7 Pro 5G", "caption": "POCO phone (representative) — Photo: Morekar, CC BY-SA 4.0, Wikimedia Commons"},
                {"buy": {"label": "🛒 Amazon par khareedein — POCO X7 Pro 5G", "url": "https://www.amazon.in/s?k=POCO+X7+Pro+5G&tag=thereports-21"}},
                "50MP Sony OIS camera, the fastest chip in this list, 6,550mAh battery and 90W charging. - Pros: Cheapest here; flagship-level speed; 12GB RAM + 256GB storage - Cons: No telephoto; software has pre-installed apps - Who should buy: Gamers who also want a good camera.",
                {
                      "h": "5. realme 14 Pro 5G — Lowest Price, Toughest"
                },
                "Price: ₹23,499–₹24,999 approx. (128GB)",
                {"img": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/db/Realme_14_Pro_Plus_back.jpg/960px-Realme_14_Pro_Plus_back.jpg", "alt": "realme 14 Pro 5G", "caption": "realme 14 Pro series (representative) — Photo: Maksdroider, CC BY-SA 4.0, Wikimedia Commons"},
                {"buy": {"label": "🛒 Amazon par khareedein — realme 14 Pro 5G", "url": "https://www.amazon.in/s?k=realme+14+Pro+5G&tag=thereports-21"}},
                "50MP Sony IMX882 OIS camera with IP66/68/69 water resistance at the lowest price here. - Pros: Best value; toughest water rating; slim design - Cons: No useful ultra-wide/telephoto; selfie camera is basic - Who should buy: Budget buyers who shoot mostly with the main camera.",
                {
                      "h": "Conclusion"
                },
                "For the complete camera system, buy the Redmi Note 14 Pro+ 5G. For zoom portraits, the Nothing Phone (3a) Pro; for value plus speed, the POCO X7 Pro."
          ],
          "author": "The Reports Desk",
          "publishedAt": "2026-12-22T21:30:00+05:30",
          "updatedAt": "2026-12-22T21:30:00+05:30",
          "sources": [],
          "tags": [
                "Buying guide",
                "Opinion"
          ],
          "slug": "best-camera-phones-under-30000-india"
    },
    {
          "id": "best-earbuds-under-2000-india",
          "category": "Technology",
          "author": "The Reports Desk",
          "publishedAt": "2026-12-22T21:29:00+05:30",
          "headline": "Best Earbuds Under ₹2,000 in India (December 2026)",
          "summary": "Compare the best earbuds under ₹2,000 in India — CMF Buds 2a, OnePlus Nord Buds 3r, realme Buds T200x, Noise Buds N2 Pro and boAt Nirvana Ion ANC Pro.",
          "body": [
                "Affiliate disclosure: This post contains affiliate links. If you buy through a link on this page, The Reports may earn a small commission at no extra cost to you. Prices were checked in December 2026 and can change; please confirm the final price before paying.",
                "Under ₹2,000, the real choice is noise cancellation (ANC) versus maximum battery. Battery figures below are brand claims with the charging case, and ANC depth is also as claimed by brands.",
                {
                      "h": "1. CMF Buds 2a — Best Overall"
                },
                "Price: ₹1,899 approx.",
                {"img": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a6/Nothing_ear_stick.jpg/960px-Nothing_ear_stick.jpg", "alt": "CMF Buds 2a", "caption": "Nothing earbuds (representative) — Photo: Premeditated, CC BY-SA 4.0, Wikimedia Commons"},
                {"buy": {"label": "🛒 Amazon par khareedein — CMF Buds 2a", "url": "https://www.amazon.in/s?k=CMF+Buds+2a&tag=thereports-21"}},
                "42dB ANC, Dirac-tuned sound and a genuinely useful app make this the safest pick for most buyers. - Pros: Real ANC; good sound tuning; helpful app - Cons: Battery drops to about 23 hours total with ANC on - Who should buy: Most people — music, calls and travel.",
                {
                      "h": "2. OnePlus Nord Buds 3r — Best Battery & Fit"
                },
                "Price: ₹1,849 approx.",
                {"img": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/40/Yamaha_TW-E3A_Earbuds_Customize%2C_Japan%3B_April_2021_%2808%29.jpg/960px-Yamaha_TW-E3A_Earbuds_Customize%2C_Japan%3B_April_2021_%2808%29.jpg", "alt": "OnePlus Nord Buds 3r", "caption": "wireless earbuds (representative) — Photo: MIKI Yoshihito. (#mikiyoshihito), CC BY 2.0, Wikimedia Commons"},
                {"buy": {"label": "🛒 Amazon par khareedein — OnePlus Nord Buds 3r", "url": "https://www.amazon.in/s?k=OnePlus+Nord+Buds+3r&tag=thereports-21"}},
                "No ANC, but up to 54 hours with the case, a comfortable fit and clear, balanced sound. - Pros: Long battery; comfortable; IP55 - Cons: No ANC; call quality is only average in noise - Who should buy: Music-first listeners who hate charging.",
                {
                      "h": "3. realme Buds T200x — Best Budget ANC"
                },
                "Price: ₹1,596 approx.",
                {"img": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/be/Latitude_Wireless_Earbuds.jpg/960px-Latitude_Wireless_Earbuds.jpg", "alt": "realme Buds T200x", "caption": "wireless earbuds (representative) — Photo: Guolinqiqi, CC BY-SA 4.0, Wikimedia Commons"},
                {"buy": {"label": "🛒 Amazon par khareedein — realme Buds T200x", "url": "https://www.amazon.in/s?k=realme+Buds+T200x&tag=thereports-21"}},
                "25dB ANC and IP55 at the lowest price in this list. - Pros: Cheapest ANC here; IP55; 48-hour total battery claim - Cons: ANC is mild compared with CMF; plastic case - Who should buy: Students and commuters on a tight budget.",
                {
                      "h": "4. Noise Buds N2 Pro — Battery Plus ANC"
                },
                "Price: ₹1,799 approx.",
                {"img": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/10/Bose_QuietComfort_Ultra_Earbuds_-_2.jpg/960px-Bose_QuietComfort_Ultra_Earbuds_-_2.jpg", "alt": "Noise Buds N2 Pro", "caption": "wireless earbuds (representative) — Photo: Kyu3, CC BY-SA 4.0, Wikimedia Commons"},
                {"buy": {"label": "🛒 Amazon par khareedein — Noise Buds N2 Pro", "url": "https://www.amazon.in/s?k=Noise+Buds+N2+Pro&tag=thereports-21"}},
                "32dB ANC with a claimed 70 hours of total battery. - Pros: ANC and long battery together; IPX5 - Cons: Sound is bass-heavy; app experience is basic - Who should buy: People who want both ANC and fewer charges.",
                {
                      "h": "5. boAt Nirvana Ion ANC Pro — Longest Battery"
                },
                "Price: ₹1,999 approx.",
                {"img": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/41/Motorola_earbuds_2%2C_Oude_Pekela_%282019%29_01.jpg/960px-Motorola_earbuds_2%2C_Oude_Pekela_%282019%29_01.jpg", "alt": "boAt Nirvana Ion ANC Pro", "caption": "wireless earbuds (representative) — Photo: Donald Trung Quoc Don (Chữ Hán: 徵國單) - Wikimedia Commons - ©, CC BY-SA 4.0, Wikimedia Commons"},
                {"buy": {"label": "🛒 Amazon par khareedein — boAt Nirvana Ion ANC Pro", "url": "https://www.amazon.in/s?k=boAt+Nirvana+Ion+ANC+Pro&tag=thereports-21"}},
                "A claimed 120 hours with the case, 32dB ANC and LDAC support for higher-quality audio on supported phones. - Pros: Huge battery; LDAC; boAt service network - Cons: At the top of the budget; IPX4 only - Who should buy: Anyone who charges earbuds once in two weeks.",
                {
                      "h": "Conclusion"
                },
                "Buy the CMF Buds 2a for the best all-round experience, the OnePlus Nord Buds 3r for battery and fit, and the realme Buds T200x if every rupee counts."
          ],
          "author": "The Reports Desk",
          "publishedAt": "2026-12-22T21:30:00+05:30",
          "updatedAt": "2026-12-22T21:30:00+05:30",
          "sources": [],
          "tags": [
                "Buying guide",
                "Opinion"
          ],
          "slug": "best-earbuds-under-2000-india"
    },
    {
          "id": "best-smartwatches-under-5000-india",
          "category": "Technology",
          "author": "The Reports Desk",
          "publishedAt": "2026-12-22T21:28:00+05:30",
          "headline": "Best Smartwatches Under ₹5,000 in India (December 2026)",
          "summary": "Compare the best smartwatches under ₹5,000 in India — realme Watch 5, CMF Watch Pro 2, Redmi Watch 5 Lite, Samsung Galaxy Fit3 and Redmi Watch Move.",
          "body": [
                "Affiliate disclosure: This post contains affiliate links. If you buy through a link on this page, The Reports may earn a small commission at no extra cost to you. Prices were checked in December 2026 and can change; please confirm the final price before paying. Health readings on budget watches are indicative, not medical measurements.",
                "Under ₹5,000, most watches look similar on paper. The differences that matter are a real built-in GPS (for runs without your phone), an AMOLED display, Bluetooth calling, and honest battery life. Always-on display and GPS cut battery sharply on every model.",
                {
                      "h": "1. realme Watch 5 — Best Overall"
                },
                "Price: ₹4,499 approx.",
                {"img": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/77/Infiniti_2.0_smartwatch.jpg/960px-Infiniti_2.0_smartwatch.jpg", "alt": "realme Watch 5", "caption": "smartwatch (representative) — Photo: The Final Checklist, CC0, Wikimedia Commons"},
                {"buy": {"label": "🛒 Amazon par khareedein — realme Watch 5", "url": "https://www.amazon.in/s?k=realme+Watch+5&tag=thereports-21"}},
                "Big 1.97-inch AMOLED screen, built-in GPS, NFC and Bluetooth calling. - Pros: Complete feature set; GPS; calling; IP68 - Cons: Large case may not suit small wrists - Who should buy: Most buyers who want everything in one watch.",
                {
                      "h": "2. CMF Watch Pro 2 — Best Round, Premium Look"
                },
                "Price: ₹4,999 approx.",
                {"img": "https://upload.wikimedia.org/wikipedia/commons/c/c9/CMF_Watch_Pro_2_with_Nothing_X_app_in_background.png", "alt": "CMF Watch Pro 2", "caption": "CMF Watch Pro 2 — Photo: Jason Howell, CC BY 3.0, Wikimedia Commons"},
                {"buy": {"label": "🛒 Amazon par khareedein — CMF Watch Pro 2", "url": "https://www.amazon.in/s?k=CMF+Watch+Pro+2&tag=thereports-21"}},
                "A round AMOLED dial with a metal finish and built-in GPS — the most premium-looking watch here. - Pros: Round premium design; GPS; calling - Cons: At the top of the budget; battery about 11 days claimed - Who should buy: People who want a watch that looks like a watch.",
                {
                      "h": "3. Redmi Watch 5 Lite — Best for Runners"
                },
                "Price: ₹3,999 approx.",
                {"img": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8d/Redmi_K60_and_Redmi_Watch_3.jpg/960px-Redmi_K60_and_Redmi_Watch_3.jpg", "alt": "Redmi Watch 5 Lite", "caption": "Redmi Watch (representative) — Photo: X-SHLIED, CC BY-SA 4.0, Wikimedia Commons"},
                {"buy": {"label": "🛒 Amazon par khareedein — Redmi Watch 5 Lite", "url": "https://www.amazon.in/s?k=Redmi+Watch+5+Lite&tag=thereports-21"}},
                "1.96-inch AMOLED, built-in GPS across satellite systems and 5ATM water resistance you can swim with. - Pros: Real GPS; swim-proof; bright display - Cons: Battery falls to 5–6 days with heavy GPS use - Who should buy: Runners and cyclists.",
                {
                      "h": "4. Samsung Galaxy Fit3 — Best Fitness Band"
                },
                "Price: ₹3,899 approx.",
                {"img": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/95/Samsung_Galaxy_Fit.jpg/960px-Samsung_Galaxy_Fit.jpg", "alt": "Samsung Galaxy Fit3", "caption": "Samsung Galaxy Fit (representative) — Photo: 嘉傑, CC BY-SA 4.0, Wikimedia Commons"},
                {"buy": {"label": "🛒 Amazon par khareedein — Samsung Galaxy Fit3", "url": "https://www.amazon.in/s?k=Samsung+Galaxy+Fit3&tag=thereports-21"}},
                "A slim band with a 1.6-inch AMOLED display, accurate tracking and Samsung build quality. - Pros: Light and comfortable; reliable tracking; long battery - Cons: No Bluetooth calling; no built-in GPS - Who should buy: Fitness-focused users, especially Samsung phone owners.",
                {
                      "h": "5. Redmi Watch Move — Best Budget Pick"
                },
                "Price: ₹2,499 approx.",
                {"img": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8d/Redmi_K60_and_Redmi_Watch_3.jpg/960px-Redmi_K60_and_Redmi_Watch_3.jpg", "alt": "Redmi Watch Move", "caption": "Redmi Watch (representative) — Photo: X-SHLIED, CC BY-SA 4.0, Wikimedia Commons"},
                {"buy": {"label": "🛒 Amazon par khareedein — Redmi Watch Move", "url": "https://www.amazon.in/s?k=Redmi+Watch+Move&tag=thereports-21"}},
                "An AMOLED screen and up to 14 days of claimed battery at half the budget. - Pros: Very affordable; AMOLED; long battery - Cons: No GPS; basic calling and sensors - Who should buy: First-time smartwatch buyers and students.",
                {
                      "h": "Conclusion"
                },
                "Buy the realme Watch 5 for the complete package, the CMF Watch Pro 2 for looks, the Redmi Watch 5 Lite for running, and the Redmi Watch Move to save money."
          ],
          "author": "The Reports Desk",
          "publishedAt": "2026-12-22T21:30:00+05:30",
          "updatedAt": "2026-12-22T21:30:00+05:30",
          "sources": [],
          "tags": [
                "Buying guide",
                "Opinion"
          ],
          "slug": "best-smartwatches-under-5000-india"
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
  var DISCLOSURE_RE = /(pending (editor|formal editor) verification|based on the linked sources|compiled (directly )?from external media sources|drafted with AI assistance|AI-assisted draft)/i;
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
          if (para && !DISCLOSURE_RE.test(para)) out.push({ p: para });
        });
        return;
      }
      if (typeof item === "object") {
        if (item.img) { out.push({ img: String(item.img), alt: String(item.alt || ""), caption: String(item.caption || "") }); return; }
        if (item.buy && item.buy.url) { out.push({ buy: { label: String(item.buy.label || "Amazon par khareedein"), url: String(item.buy.url) } }); return; }
        var heading = item.h != null ? item.h : item.heading;
        var para = item.p != null ? item.p :
          (item.paragraph != null ? item.paragraph : item.text);
        if (heading != null && String(heading).trim()) {
          out.push({ h: String(heading).trim() });
        } else if (para != null && String(para).trim()) {
          String(para).split(/\n\s*\n/).forEach(function (chunk) {
            chunk = chunk.trim();
            if (chunk && !DISCLOSURE_RE.test(chunk)) out.push({ p: chunk });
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
      fromDb: true
    };
  }

  /* Published stories from the database, newest first.
     Resolves to [] on any failure so callers fall back to static stories. */

  /* Story photos (editor decision 2026-12-25, auto photo system
     removed): ONLY a photo the editor uploaded herself (Supabase
     Storage "story-images") renders. Anything else (auto/stock/
     agency URLs) never renders. Static Opinion buying-guide product
     photos in this bundle are separate, editor-directed content. */
  function beginPhotoRender() {}
  function withPhotoFallback(story) { return story; }
  function storyPhoto(story) {
    var url = String((story && (story.imageUrl || story.image_url)) || "").trim();
    if (/^https:\/\/[^\s"']+\/storage\/v1\/object\/public\/story-images\//i.test(url)) return url;
    var caption = String((story && (story.imageCaption || story.image_caption)) || "");
    return "";
  }
  function storyPhotoCaption(story) {
    /* Caption = headline (editor decision 2026-12-26) for Google Images. */
    return storyPhoto(story) ? String((story && story.headline) || "").trim() : "";
  }
  function dbPhoto(story) { return storyPhoto(story); }
  /* Existing uploads display resized via free weserv image proxy
     (Supabase transforms are paid); original stays in storage and is
     the onerror fallback + share image. New uploads are compressed
     in admin before upload. */
  function headlineSlug(headline) {
    return String(headline || "story-photo").toLowerCase()
      .normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")
      .slice(0, 100).replace(/-+$/g, "") || "story-photo";
  }
  /* Image link carries the headline (editor, 2026-12-26) for Google
     Images: /images/<headline-slug>--<story-slug>.webp. */
  function displayPhoto(story, width) {
    var slug = String(story.slug || story.id || "story");
    return "/images/" + headlineSlug(story.headline) + "--" + slug +
      ".webp?w=" + width;
  }
  function photoFigure(story, cls, eager) {
    var url = storyPhoto(story);
    if (!url) return "";
    var caption = storyPhotoCaption(story);
    return '<figure class="story-photo ' + esc(cls || "") + '">' +
      '<img src="' + esc(displayPhoto(story, eager ? 900 : 600)) + '" alt="' + esc(story.headline || "Story photo") + '"' +
      (eager ? ' loading="eager" fetchpriority="high"' : ' loading="lazy" fetchpriority="low"') + ' decoding="async" width="1200" height="675"' +
      ' onerror="if(!this.dataset.fb){this.dataset.fb=1;this.src=\'' + esc(displayPhoto(story, 1200)) + '\';}else if(!this.dataset.fb2){this.dataset.fb2=1;this.src=\'/api/og-image?slug=' + encodeURIComponent(story.slug || story.id || "") + '\';}else{this.closest(\'figure\').remove();}">' +
      (caption ? "<figcaption>" + esc(caption) + "</figcaption>" : "") + "</figure>";
  }

  var LIGHT = "slug,headline,summary,category,author,image_url,image_caption,published_at,updated_at,tags";
  function rest(path) {
    var cfg = window.TheReportsConfig;
    if (!cfg || !window.fetch) return Promise.resolve(null);
    return fetch(cfg.SUPABASE_URL + "/rest/v1/" + path, {
      headers: { apikey: cfg.SUPABASE_PUBLISHABLE_KEY, Authorization: "Bearer " + cfg.SUPABASE_PUBLISHABLE_KEY }
    }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
  }
  /* Light list fetch: no article bodies (was select=* on all stories,
     ~714KB gz). Homepage needs ~80, section its category, search light. */
  /* Egress fix 2026-12-28: read via the CDN-cached /api/stories route
     (Vercel s-maxage=30) instead of hitting Supabase on every view;
     direct REST stays as a failure-only fallback. */
  function cachedStories(params) {
    if (!window.fetch) return Promise.resolve(null);
    return fetch("/api/stories?" + params, { cache: "no-cache" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; });
  }
  /* Static snapshot fallback (refreshed 2026-12-30): if Supabase is restricted
     (402) the API route already serves the snapshot; this covers the
     API route itself failing, so stories stay readable either way. */
  var snapshotPromise = null;
  function snapshotStories() {
    if (!window.fetch) return Promise.resolve([]);
    if (!snapshotPromise) {
      snapshotPromise = fetch("/assets/data/stories-snapshot-20261230.json")
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) { return d && Array.isArray(d.stories) ? d.stories : []; })
        .catch(function () { return []; });
    }
    return snapshotPromise;
  }
  function fetchDbStories(opts) {
    opts = opts || {};
    var limit = Math.min(80, opts.limit || 80);
    var p = "limit=" + limit;
    if (opts.category) p += "&category=" + encodeURIComponent(opts.category);
    return cachedStories(p).then(function (rows) {
      if (Array.isArray(rows) && rows.length) return rows.map(rowToStory);
      return snapshotStories().then(function (snap) {
        var out = snap.filter(function (s) {
          return !opts.category || s.category === opts.category;
        }).slice(0, limit);
        if (out.length) return out.map(rowToStory);
        var q = "stories?select=" + LIGHT + "&order=published_at.desc&limit=" + limit;
        if (opts.category) q += "&category=eq." + encodeURIComponent(opts.category);
        return rest(q).then(function (r2) {
          return Array.isArray(r2) ? r2.map(rowToStory) : [];
        });
      });
    });
  }
  function fetchDbStory(slug) {
    if (!slug) return Promise.resolve(null);
    return cachedStories("slug=" + encodeURIComponent(slug)).then(function (rows) {
      if (Array.isArray(rows) && rows[0]) return rowToStory(rows[0]);
      return snapshotStories().then(function (snap) {
        var hit = snap.filter(function (s) { return s.slug === slug; })[0];
        if (hit) return rowToStory(hit);
        var q = "stories?select=" + LIGHT + ",body,sources,meta_title,meta_description&slug=eq." +
          encodeURIComponent(slug) + "&limit=1";
        return rest(q).then(function (r2) {
          return Array.isArray(r2) && r2[0] ? rowToStory(r2[0]) : null;
        });
      });
    });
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

  /* Evergreen buying guides share headline/tag tokens ("Best ... in
     India (December 2026)", Buying guide) and must never collapse into
     one another as same-event duplicates. */
  var BUYING_GUIDES = {
    "best-phones-under-20000-india": true,
    "best-laptops-under-50000-india": true,
    "best-camera-phones-under-30000-india": true,
    "best-earbuds-under-2000-india": true,
    "best-smartwatches-under-5000-india": true
  };
  function sameEvent(a, b) {
    if ((a.slug || a.id) === (b.slug || b.id)) return true;
    if (BUYING_GUIDES[a.slug || a.id] && BUYING_GUIDES[b.slug || b.id]) return false;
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


  /* Group stories by IST calendar day, newest day first and newest
     story first within each day. Used for day-wise section/search pages:
     one day per page with Previous/Next day navigation. */
  function istDayParts(iso) {
    var d = new Date(iso || "");
    if (isNaN(d)) return null;
    var parts = {};
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Kolkata", day: "2-digit", month: "2-digit", year: "numeric"
    }).formatToParts(d).forEach(function (part) { parts[part.type] = part.value; });
    if (!parts.year || !parts.month || !parts.day) return null;
    return {
      key: parts.year + "-" + parts.month + "-" + parts.day,
      label: d.toLocaleDateString("en-IN", {
        day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata"
      })
    };
  }
  function groupStoriesByDay(list) {
    var sorted = (list || []).slice().sort(function (a, b) {
      return (Date.parse(b.publishedAt || b.updatedAt || "") || 0) -
             (Date.parse(a.publishedAt || a.updatedAt || "") || 0);
    });
    var groups = [], byKey = {};
    sorted.forEach(function (story) {
      var day = istDayParts(story.publishedAt || story.updatedAt);
      var key = day ? day.key : "undated";
      if (!byKey[key]) {
        byKey[key] = { key: key, label: day ? day.label : "Undated", stories: [] };
        groups.push(byKey[key]);
      }
      byKey[key].stories.push(story);
    });
    groups.sort(function (a, b) {
      if (a.key === "undated") return 1;
      if (b.key === "undated") return -1;
      return a.key < b.key ? 1 : (a.key > b.key ? -1 : 0);
    });
    return groups;
  }

  function canonicalUrl(story) {
    return "https://www.thereports.co.in/news/" +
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
    photoPoolSize: 0,
    dbPhoto: dbPhoto,
    storyPhoto: storyPhoto,
    storyPhotoCaption: storyPhotoCaption,
    photoFigure: photoFigure,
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
    groupStoriesByDay: groupStoriesByDay,
    canonicalUrl: canonicalUrl,
    shareUrls: shareUrls,
    esc: esc
  };
})();
