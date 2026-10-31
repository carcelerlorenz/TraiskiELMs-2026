// Mabisang Komunikasyon (MABKOM): sa Filipino. Format: tingnan ang index.js.

export default {
    code: "MABKOM",
    // Handout headings in Filipino (handoutLabels.fil in ../handoutPdf.js).
    language: "fil",
    modules: [
        {
            title: "Kalikasan at Proseso ng Komunikasyon",
            description: "Kahulugan, mga elemento, at mga modelo ng komunikasyon",
            term: "1st Term",
            handout: {
                objectives: [
                    "maipaliwanag ang kahulugan at kalikasan ng komunikasyon;",
                    "matukoy ang mga elemento ng proseso ng komunikasyon;",
                    "maihambing ang linear, interaktibo, at transaksiyonal na modelo ng komunikasyon."
                ],
                content: [
                    ["h", "1. Ano ang komunikasyon?"],
                    ["p", "Ang komunikasyon ay proseso ng pagpapahayag at pagbabahagi ng impormasyon, ideya, at damdamin sa pamamagitan ng mga salita, kilos, at simbolo. Ito ay isang proseso (nagaganap sa paglipas ng panahon), dinamiko (patuloy na nagbabago), at hindi na mababawi kapag naipadala na ang mensahe."],
                    ["h", "2. Mga elemento ng komunikasyon"],
                    ["table", {
                        widths: [0.28, 0.72],
                        labels: true,
                        rows: [
                            ["Elemento", "Kahulugan"],
                            ["Tagapagpadala", "Ang pinagmumulan ng mensahe; bumubuo at nag-e-encode nito."],
                            ["Mensahe", "Ang impormasyon, ideya, o damdaming ibinabahagi."],
                            ["Daluyan (channel)", "Ang paraan ng paghahatid: harapang usapan, tawag, chat, video."],
                            ["Tagatanggap", "Ang tumatanggap at nagde-decode ng mensahe."],
                            ["Tugon (feedback)", "Ang sagot o reaksiyon ng tagatanggap."],
                            ["Sagabal (noise)", "Anumang humahadlang sa pag-unawa: ingay, pagod, maling salin."],
                            ["Konteksto", "Ang lugar, oras, ugnayan, at kultura kung saan nagaganap ang komunikasyon."]
                        ]
                    }],
                    ["h", "3. Mga modelo ng komunikasyon"],
                    ["term", "Linear", "Isang direksiyon lamang, mula sa tagapagpadala patungo sa tagatanggap. Halimbawa: ang modelo nina Shannon at Weaver (1949), na nagdagdag ng konsepto ng sagabal."],
                    ["term", "Interaktibo", "May tugon mula sa tagatanggap, ngunit nagpapalitan sila ng papel nang paisa-isa. Halimbawa: ang modelo ni Wilbur Schramm."],
                    ["term", "Transaksiyonal", "Sabay na nagpapadala at tumatanggap ang mga kalahok, gaya sa isang harapang usapan. Halimbawa: ang modelo ni Dean Barnlund (1970)."],
                    ["note", "Hindi lamang salita ang mensahe: kasama rito ang tono, ekspresyon ng mukha, at kilos ng katawan."]
                ],
                questions: [
                    "Ano ang ibig sabihin ng pahayag na hindi na mababawi ang komunikasyon?",
                    "Anong elemento ng komunikasyon ang malakas na tugtog sa labas habang may nag-uulat?",
                    "Ano ang pagkakaiba ng interaktibo at transaksiyonal na modelo?",
                    "Sino ang nagbuo ng modelong nagpakilala ng konsepto ng sagabal?",
                    "Magbigay ng dalawang halimbawa ng daluyan ng komunikasyon."
                ],
                answers: [
                    "Kapag naipadala na ang mensahe, hindi na ito mababawi; maaari lamang itong ipaliwanag o ituwid.",
                    "Sagabal (noise).",
                    "Sa interaktibo, paisa-isa ang pagpapalitan ng papel; sa transaksiyonal, sabay na nagpapadala at tumatanggap ang mga kalahok.",
                    "Sina Claude Shannon at Warren Weaver (1949).",
                    "Alinmang dalawa: harapang usapan, tawag sa telepono, chat, video call, liham."
                ]
            },
            assignments: [
                { title: "Pagsusuri ng Isang Usapan", rubric: [["Wastong pagtukoy sa lahat ng elemento", 10], ["Pagtukoy sa sagabal at mungkahing solusyon", 6], ["Malinaw na pagkakasulat", 4]], instructions: "Pumili ng isang tunay na usapang nasaksihan mo (sa bahay, paaralan, o pampublikong lugar). Ilarawan ito at tukuyin ang bawat elemento ng komunikasyon: tagapagpadala, mensahe, daluyan, tagatanggap, tugon, sagabal, at konteksto. Magmungkahi ng paraan upang mabawasan ang sagabal. Huwag isulat ang tunay na pangalan ng mga tao." },
                { title: "Modelo ng Komunikasyon Diagram", rubric: [["Tatlong wastong diagram", 12], ["Halimbawa mula sa sariling karanasan para sa bawat isa", 8]], instructions: "Gumuhit ng diagram ng linear, interaktibo, at transaksiyonal na modelo ng komunikasyon. Sa ilalim ng bawat isa, magbigay ng halimbawang sitwasyon mula sa sarili mong karanasan na angkop dito at ipaliwanag kung bakit." }
            ]
        },
        {
            title: "Berbal at Di-berbal na Komunikasyon",
            description: "Wika, kilos, espasyo, oras, at tono bilang paraan ng pagpapahayag",
            term: "1st Term",
            handout: {
                objectives: [
                    "maipaliwanag ang pagkakaiba ng berbal at di-berbal na komunikasyon;",
                    "matukoy ang mga uri ng di-berbal na komunikasyon;",
                    "magamit nang angkop ang di-berbal na hudyat sa pakikipag-usap."
                ],
                content: [
                    ["h", "1. Berbal na komunikasyon"],
                    ["p", "Gumagamit ang berbal na komunikasyon ng mga salita, pasalita man o pasulat. Mahalaga ang angkop na pagpili ng salita: pormal sa ulat at liham, impormal sa kaibigan."],
                    ["h", "2. Di-berbal na komunikasyon"],
                    ["table", {
                        widths: [0.26, 0.74],
                        labels: true,
                        rows: [
                            ["Uri", "Kahulugan at halimbawa"],
                            ["Kinesika", "Kilos ng katawan, kumpas, at ekspresyon ng mukha: pagtango, pagkumpas ng kamay."],
                            ["Oculesics", "Paggamit ng mata: pagtingin sa kausap bilang tanda ng pakikinig."],
                            ["Haptika", "Paghawak: pagmamano, tapik sa balikat."],
                            ["Proksemika", "Paggamit ng espasyo o distansiya sa kausap."],
                            ["Kronemika", "Paggamit ng oras: pagdating nang maaga o huli."],
                            ["Paralinggwistika", "Paraan ng pagsasalita: tono, lakas, bilis, at paghinto ng tinig."],
                            ["Objectics", "Mga bagay at kasuotan: uniporme, alahas."]
                        ]
                    }],
                    ["h", "3. Distansiya sa pakikipag-usap (Edward T. Hall)"],
                    ["p", "Intimate: hanggang 0.45 metro (malapit na pamilya). Personal: 0.45 hanggang 1.2 metro (magkaibigan). Social: 1.2 hanggang 3.6 metro (pormal na pakikipag-usap). Public: higit sa 3.6 metro (pagtatalumpati)."],
                    ["note", "Magkakaiba ang kahulugan ng kilos sa iba't ibang kultura. Halimbawa, ang pagnguso upang magturo ay karaniwan sa Pilipinas ngunit maaaring hindi maunawaan ng ibang lahi."]
                ],
                questions: [
                    "Ano ang pagkakaiba ng berbal at di-berbal na komunikasyon?",
                    "Anong uri ng di-berbal na komunikasyon ang pagmamano?",
                    "Anong uri ang pagsasalita nang malakas at mabilis kapag galit?",
                    "Ayon kay Hall, anong distansiya ang karaniwan sa pagtatalumpati?",
                    "Bakit kailangang isaalang-alang ang kultura sa paggamit ng di-berbal na hudyat?"
                ],
                answers: [
                    "Gumagamit ng salita ang berbal; ang di-berbal ay gumagamit ng kilos, espasyo, oras, tono, at mga bagay.",
                    "Haptika (paghawak).",
                    "Paralinggwistika.",
                    "Public (higit sa 3.6 metro).",
                    "Dahil magkakaiba ang kahulugan ng parehong kilos sa iba't ibang kultura."
                ]
            },
            assignments: [
                { title: "Photo Essay: Di-berbal na Hudyat", rubric: [["Anim na orihinal na larawan ng iba't ibang uri", 12], ["Wastong paliwanag ng kahulugan", 8]], instructions: "Kumuha ng anim na orihinal na larawan (may pahintulot ng mga nasa larawan) na nagpapakita ng iba't ibang uri ng di-berbal na komunikasyon. Sa ilalim ng bawat isa, tukuyin ang uri at ipaliwanag ang kahulugan nito sa kontekstong Pilipino." },
                { title: "Obserbasyon ng Komunikasyong Di-berbal", rubric: [["Talaan ng obserbasyon sa tatlong sitwasyon", 9], ["Wastong pagsusuri ayon sa mga uri", 8], ["Repleksiyon", 3]], instructions: "Magmasid ng di-berbal na komunikasyon sa tatlong sitwasyon (halimbawa: sa hapag-kainan, sa jeep, sa klase). Itala ang mga nakitang kilos, distansiya, tono, at paggamit ng oras, at suriin ang kahulugan ng mga ito. Tapusin sa maikling repleksiyon." },
                { title: "Pagsulat ng Iskrip na may Di-berbal na Direksiyon", rubric: [["Iskrip na may malinaw na usapan", 8], ["Angkop na di-berbal na direksiyon sa bawat bahagi", 8], ["Pagkamalikhain", 4]], instructions: "Sumulat ng maikling iskrip (isa hanggang dalawang pahina) ng usapan sa pagitan ng dalawa o tatlong tauhan. Lagyan ito ng direksiyon kung paano kikilos, gagamit ng espasyo, at magsasalita (tono at lakas) ang mga tauhan, upang maipakita kung paano binabago ng di-berbal na hudyat ang kahulugan ng mga salita." }
            ]
        },
        {
            title: "Mabisang Pakikinig at Pagsasalita",
            description: "Aktibong pakikinig, mga uri ng pagsasalita, at mga katangian ng mahusay na tagapagsalita",
            term: "2nd Term",
            handout: {
                objectives: [
                    "maipaliwanag ang pagkakaiba ng pagdinig at pakikinig;",
                    "maisagawa ang mga hakbang ng aktibong pakikinig;",
                    "makapagsalita nang malinaw, maayos, at angkop sa tagapakinig."
                ],
                content: [
                    ["h", "1. Pagdinig at pakikinig"],
                    ["p", "Ang pagdinig ay ang pisikal na pagtanggap ng tunog ng tainga. Ang pakikinig ay ang aktibong pag-unawa, pagsusuri, at pagtugon sa narinig. Maaaring makarinig nang hindi nakikinig."],
                    ["h", "2. Aktibong pakikinig"],
                    ["bullet", "Tumingin sa kausap at iwasan ang mga abala gaya ng cellphone."],
                    ["bullet", "Huwag sumabat; hintaying matapos ang nagsasalita."],
                    ["bullet", "Magtanong upang linawin: 'Ang ibig mo bang sabihin ay...?'"],
                    ["bullet", "Ibuod sa sariling salita ang narinig upang matiyak ang pag-unawa."],
                    ["h", "3. Mga uri ng pagsasalita ayon sa paghahanda"],
                    ["table", {
                        widths: [0.28, 0.72],
                        labels: true,
                        rows: [
                            ["Uri", "Paglalarawan"],
                            ["Biglaan (impromptu)", "Walang paghahanda; agad na pagsasalita sa ibinigay na paksa."],
                            ["Ekstemporanyo", "May balangkas ngunit hindi kabisado ang bawat salita."],
                            ["Isinaulo (memorized)", "Kabisado ang buong talumpati."],
                            ["Binabasa (manuscript)", "Binabasa mula sa nakasulat na teksto, gaya ng ulat sa balita."]
                        ]
                    }],
                    ["h", "4. Katangian ng mahusay na tagapagsalita"],
                    ["p", "Malinaw ang bigkas at sapat ang lakas ng tinig; maayos ang pagkakasunod-sunod ng ideya; may tiwala sa sarili; tumitingin sa mga tagapakinig; at iniaangkop ang wika at halimbawa sa tagapakinig."],
                    ["note", "Ang mahusay na tagapagsalita ay mahusay ring tagapakinig: binabasa niya ang reaksiyon ng mga nakikinig at iniaangkop ang sarili."]
                ],
                questions: [
                    "Ano ang pagkakaiba ng pagdinig at pakikinig?",
                    "Magbigay ng dalawang hakbang ng aktibong pakikinig.",
                    "Anong uri ng pagsasalita ang may balangkas ngunit hindi kabisado ang bawat salita?",
                    "Anong uri ng pagsasalita ang karaniwang ginagamit ng tagapagbalita sa telebisyon?",
                    "Magbigay ng dalawang katangian ng mahusay na tagapagsalita."
                ],
                answers: [
                    "Pisikal na pagtanggap ng tunog ang pagdinig; aktibong pag-unawa at pagtugon ang pakikinig.",
                    "Alinmang dalawa sa nakalista sa handout.",
                    "Ekstemporanyo.",
                    "Binabasa (manuscript).",
                    "Alinmang dalawa: malinaw na bigkas, sapat na lakas ng tinig, maayos na ideya, tiwala sa sarili, pagtingin sa tagapakinig, pag-aangkop sa tagapakinig."
                ]
            },
            assignments: [
                { title: "Talaan ng Aktibong Pakikinig", rubric: [["Buod ng tatlong pinakinggang materyal", 9], ["Mga tanong na nagpapalinaw at pagsusuri", 7], ["Repleksiyon sa sariling pakikinig", 4]], instructions: "Makinig sa tatlong materyal (halimbawa: isang balita, isang podcast, at isang talumpati). Para sa bawat isa, isulat ang buod sa sariling salita, dalawang tanong na nais mong itanong sa nagsasalita, at ang pangunahing mensahe. Tapusin sa repleksiyon tungkol sa sarili mong gawi sa pakikinig." },
                { title: "Balangkas ng Ekstemporanyong Talumpati", rubric: [["Malinaw na balangkas: panimula, katawan, wakas", 10], ["Angkop na mga halimbawa at datos", 6], ["Kaugnayan sa paksa at tagapakinig", 4]], instructions: "Pumili ng isang napapanahong isyu sa inyong komunidad. Gumawa ng balangkas ng tatlo hanggang limang minutong ekstemporanyong talumpati: panimula, tatlong pangunahing punto na may halimbawa o datos, at wakas. Isulat din kung sino ang iyong tagapakinig at paano mo iniangkop ang talumpati sa kanila." }
            ]
        },
        {
            title: "Wika, Kultura, at Komunikasyong Interkultural",
            description: "Mga barayti ng wika at mabisang pakikipag-usap sa iba't ibang kultura",
            term: "2nd Term",
            handout: {
                objectives: [
                    "matukoy ang mga barayti ng wika;",
                    "maipaliwanag ang ugnayan ng wika at kultura;",
                    "makipag-usap nang magalang at mabisa sa mga taong iba ang kultura."
                ],
                content: [
                    ["h", "1. Mga barayti ng wika"],
                    ["table", {
                        widths: [0.22, 0.78],
                        labels: true,
                        rows: [
                            ["Barayti", "Kahulugan at halimbawa"],
                            ["Dayalek", "Barayti ayon sa lugar: ang Tagalog ng Batangas at ng Maynila."],
                            ["Sosyolek", "Barayti ayon sa pangkat panlipunan: wika ng kabataan, gay lingo."],
                            ["Idyolek", "Natatanging paraan ng pagsasalita ng isang tao."],
                            ["Etnolek", "Barayting nagmula sa isang pangkat-etniko."],
                            ["Register", "Wika ng isang larangan o propesyon: wika ng doktor, abogado, guro."],
                            ["Pidgin", "Pinagsamang wika na walang katutubong tagapagsalita, ginagamit ng mga taong magkaiba ang wika."],
                            ["Creole", "Pidgin na naging unang wika ng isang pamayanan: ang Chavacano ng Zamboanga."]
                        ]
                    }],
                    ["h", "2. Wika at kultura"],
                    ["p", "Ipinapakita ng wika ang pinahahalagahan ng isang kultura. Halimbawa, maraming salita sa Filipino para sa iba't ibang anyo ng bigas at kanin (palay, bigas, kanin, sinangag, tutong), dahil mahalaga ang palay sa ating kabuhayan. Ang 'po' at 'opo' ay nagpapakita ng paggalang sa nakatatanda."],
                    ["h", "3. Komunikasyong interkultural"],
                    ["p", "Ito ang komunikasyon sa pagitan ng mga taong magkaiba ang kultura. Maaaring magkaroon ng hindi pagkakaunawaan dahil sa magkaibang wika, kilos, at paniniwala. Iwasan ang stereotyping (paghusga sa isang tao batay sa pangkat niya) at etnosentrismo (paniniwalang mas mataas ang sariling kultura)."],
                    ["bullet", "Magtanong nang magalang kapag hindi sigurado."],
                    ["bullet", "Gumamit ng simpleng wika at iwasan ang mga salitang balbal na hindi nila alam."],
                    ["bullet", "Igalang ang kanilang mga kaugalian at paniniwala."],
                    ["note", "Ayon sa Komisyon sa Wikang Filipino, mahigit 130 ang katutubong wika sa Pilipinas. Ang paggalang sa wika ng iba ay paggalang sa kanilang pagkakakilanlan."]
                ],
                questions: [
                    "Anong barayti ng wika ang Chavacano?",
                    "Ano ang pagkakaiba ng dayalek at sosyolek?",
                    "Anong barayti ng wika ang mga terminong ginagamit ng mga nars sa ospital?",
                    "Ano ang etnosentrismo?",
                    "Magbigay ng isang paraan upang maging mabisa ang komunikasyong interkultural."
                ],
                answers: [
                    "Creole.",
                    "Ang dayalek ay ayon sa lugar; ang sosyolek ay ayon sa pangkat panlipunan.",
                    "Register.",
                    "Paniniwalang mas mataas o mas mabuti ang sariling kultura kaysa sa iba.",
                    "Alinman sa nakalista sa handout, halimbawa: magtanong nang magalang kapag hindi sigurado."
                ]
            },
            assignments: [
                { title: "Talahuluganan ng Barayti ng Wika", rubric: [["Dalawampung salita mula sa iba't ibang barayti", 12], ["Wastong pagtukoy ng barayti at kahulugan", 8]], instructions: "Mangalap ng dalawampung salita o pahayag mula sa iba't ibang barayti ng wika sa inyong lugar (dayalek, sosyolek, register, at iba pa). Ilagay sa talahanayan ang salita, ang barayti nito, ang kahulugan, at isang halimbawang pangungusap." },
                { title: "Panayam sa Taong Iba ang Kultura", rubric: [["Panayam na may hindi bababa sa walong tanong", 8], ["Pagsusuri ng pagkakaiba at pagkakatulad", 8], ["Repleksiyon sa natutuhan", 4]], instructions: "Kapanayamin ang isang taong iba ang kultura o unang wika sa iyo (halimbawa: mula sa ibang rehiyon o pangkat-etniko), nang may pahintulot niya. Magtanong ng hindi bababa sa walong tanong tungkol sa kanilang wika, kaugalian, at karanasan sa pakikipag-usap sa ibang kultura. Isulat ang panayam, ang mga natuklasang pagkakaiba at pagkakatulad, at ang iyong repleksiyon." },
                { title: "Gabay sa Magalang na Pakikipag-usap", rubric: [["Hindi bababa sa walong wastong tip", 8], ["Angkop na halimbawa sa bawat tip", 8], ["Malinaw at kaakit-akit na disenyo", 4]], instructions: "Gumawa ng isang pahinang gabay (infographic o leaflet) para sa mga bisita o bagong lipat sa inyong lugar tungkol sa magalang at mabisang pakikipag-usap sa mga tagaroon. Magbigay ng hindi bababa sa walong tip na may halimbawa." }
            ]
        },
        {
            title: "Pagsulat ng Tekstong Impormatibo at Persuweysib",
            description: "Mga katangian, estruktura, at paraan ng panghihikayat",
            term: "3rd Term",
            handout: {
                objectives: [
                    "maihambing ang tekstong impormatibo at persuweysib;",
                    "matukoy ang ethos, pathos, at logos sa isang teksto;",
                    "makasulat ng maikling tekstong impormatibo at persuweysib."
                ],
                content: [
                    ["h", "1. Tekstong impormatibo"],
                    ["p", "Layunin ng tekstong impormatibo na magbigay ng tumpak na impormasyon nang walang kinikilingan. Batay ito sa mga datos at katotohanan, gumagamit ng mga pantulong gaya ng talahanayan at larawan, at may malinaw na sanggunian. Halimbawa: balita, ulat, artikulo sa ensiklopedya."],
                    ["h", "2. Tekstong persuweysib"],
                    ["p", "Layunin nitong hikayatin ang mambabasa na paniwalaan o gawin ang isang bagay. Halimbawa: patalastas, editoryal, talumpati ng kandidato, liham ng pakiusap."],
                    ["table", {
                        widths: [0.2, 0.8],
                        labels: true,
                        rows: [
                            ["Paraan", "Kahulugan (ayon kay Aristoteles)"],
                            ["Ethos", "Kredibilidad ng nagsasalita: 'Bilang isang doktor na may 20 taong karanasan...'"],
                            ["Pathos", "Pag-antig sa damdamin: kuwento ng batang nawalan ng tirahan dahil sa baha."],
                            ["Logos", "Lohika at ebidensiya: datos, estadistika, at makatwirang paliwanag."]
                        ]
                    }],
                    ["h", "3. Estruktura ng sanaysay"],
                    ["term", "Panimula", "Kumuha ng atensiyon at ilahad ang pangunahing ideya o paninindigan."],
                    ["term", "Katawan", "Mga talata ng paliwanag o katwiran, bawat isa may ebidensiya."],
                    ["term", "Wakas", "Ibuod ang mga punto; sa persuweysib, maglagay ng panawagan sa pagkilos."],
                    ["note", "Kahit nanghihikayat, dapat totoo ang lahat ng datos at banggitin ang pinagkunan. Ang panlilinlang ay sumisira sa tiwala ng mambabasa."]
                ],
                questions: [
                    "Ano ang pangunahing pagkakaiba ng tekstong impormatibo at persuweysib?",
                    "Anong paraan ng panghihikayat ang paggamit ng estadistika?",
                    "Anong paraan ang ginagamit kapag nagkukuwento ng nakaaantig na karanasan?",
                    "Ano ang dapat ilagay sa wakas ng isang tekstong persuweysib?",
                    "Magbigay ng dalawang halimbawa ng tekstong impormatibo."
                ],
                answers: [
                    "Nagbibigay ng impormasyon nang walang kinikilingan ang impormatibo; nanghihikayat ang persuweysib.",
                    "Logos.",
                    "Pathos.",
                    "Buod ng mga punto at panawagan sa pagkilos.",
                    "Alinmang dalawa: balita, ulat, artikulo sa ensiklopedya, manwal."
                ]
            },
            assignments: [
                { title: "Tekstong Impormatibo tungkol sa Komunidad", rubric: [["Tumpak na impormasyon na may sanggunian", 10], ["Maayos na estruktura", 6], ["Wastong gramatika at baybay", 4]], instructions: "Sumulat ng tekstong impormatibo (400 hanggang 600 salita) tungkol sa isang lugar, produkto, o tradisyon ng inyong bayan. Gumamit ng hindi bababa sa dalawang mapagkakatiwalaang sanggunian at isang talahanayan, larawan, o grap." },
                { title: "Pagsusuri ng Patalastas", rubric: [["Wastong pagtukoy ng ethos, pathos, at logos", 12], ["Pagsusuri ng bisa ng patalastas", 8]], instructions: "Pumili ng dalawang patalastas (sa telebisyon, radyo, o social media). Para sa bawat isa, ilarawan ito, tukuyin ang paggamit ng ethos, pathos, at logos na may tiyak na halimbawa, at suriin kung gaano ito kabisa at kung may nakaliligaw na pahayag." },
                { title: "Sanaysay na Persuweysib", rubric: [["Malinaw na paninindigan", 5], ["Hindi bababa sa tatlong katwiran na may ebidensiya", 12], ["Paggamit ng ethos, pathos, at logos", 5], ["Wastong gramatika at sanggunian", 3]], instructions: "Sumulat ng sanaysay na persuweysib (500 hanggang 700 salita) tungkol sa isang isyu sa paaralan o komunidad (halimbawa: pagbabawal ng single-use plastic sa kantina). Ilahad ang iyong paninindigan, magbigay ng hindi bababa sa tatlong katwiran na may ebidensiya, at tapusin sa panawagan sa pagkilos. Banggitin ang mga sanggunian." }
            ]
        },
        {
            title: "Komunikasyon sa Digital na Mundo",
            description: "Netiquette, pagsusuri ng impormasyon, at responsableng paggamit ng social media",
            term: "3rd Term",
            handout: {
                objectives: [
                    "maisagawa ang netiquette sa online na komunikasyon;",
                    "masuri kung mapagkakatiwalaan ang impormasyon at matukoy ang maling balita;",
                    "maipaliwanag ang mga batas na may kinalaman sa online na komunikasyon."
                ],
                content: [
                    ["h", "1. Netiquette"],
                    ["bullet", "Magsulat nang magalang; ang pagsulat sa lahat ng malalaking titik ay parang pagsigaw."],
                    ["bullet", "Mag-isip bago mag-post: mananatili ito online kahit burahin."],
                    ["bullet", "Igalang ang pribadong buhay ng iba: huwag mag-post ng larawan o impormasyon ng iba nang walang pahintulot."],
                    ["bullet", "Gumamit ng angkop na wika ayon sa kausap: pormal sa guro at sa opisyal na email."],
                    ["h", "2. Pagsusuri ng impormasyon: ang SIFT"],
                    ["term", "Stop (Huminto)", "Huwag agad maniwala o mag-share."],
                    ["term", "Investigate the source (Suriin ang pinagmulan)", "Sino ang naglathala? Kilala ba at mapagkakatiwalaan?"],
                    ["term", "Find better coverage (Maghanap ng iba pang ulat)", "Iniuulat din ba ito ng mga mapagkakatiwalaang news outlet?"],
                    ["term", "Trace claims (Hanapin ang orihinal)", "Saan talaga nagmula ang pahayag, larawan, o quote?"],
                    ["p", "Mga palatandaan ng maling balita: nakagugulat na pamagat, walang petsa o may-akda, maraming maling baybay, at humihimok na i-share agad."],
                    ["h", "3. Mga batas"],
                    ["p", "Ang Data Privacy Act of 2012 (RA 10173) ay nagpoprotekta sa personal na impormasyon. Ang Cybercrime Prevention Act of 2012 (RA 10175) ay nagpaparusa sa mga krimen online, kabilang ang cyber libel at identity theft."],
                    ["note", "Bago mag-share, itanong: Totoo ba ito? Makatutulong ba ito? Makasasakit ba ito ng iba?"]
                ],
                questions: [
                    "Bakit hindi dapat magsulat sa lahat ng malalaking titik online?",
                    "Ano ang ibig sabihin ng SIFT?",
                    "Magbigay ng dalawang palatandaan ng maling balita.",
                    "Anong batas ang nagpoprotekta sa personal na impormasyon?",
                    "Anong batas ang tumutukoy sa cyber libel?"
                ],
                answers: [
                    "Dahil binabasa ito na parang pagsigaw.",
                    "Stop, Investigate the source, Find better coverage, Trace claims.",
                    "Alinmang dalawa: nakagugulat na pamagat, walang petsa o may-akda, maraming maling baybay, humihimok na i-share agad.",
                    "Data Privacy Act of 2012 (RA 10173).",
                    "Cybercrime Prevention Act of 2012 (RA 10175)."
                ]
            },
            assignments: [
                { title: "Fact-Check Report", rubric: [["Tatlong online na pahayag na sinuri gamit ang SIFT", 12], ["Wastong hatol na may ebidensiya at sanggunian", 8]], instructions: "Pumili ng tatlong pahayag o post na kumakalat online. Suriin ang bawat isa gamit ang apat na hakbang ng SIFT, itala ang mga natuklasan, at magbigay ng hatol (totoo, mali, o kulang sa konteksto) na may sanggunian." },
                { title: "Netiquette Infographic", rubric: [["Hindi bababa sa walong wastong tuntunin", 8], ["Angkop na halimbawa at disenyo", 7], ["Pagbanggit sa mga kaugnay na batas", 5]], instructions: "Gumawa ng infographic tungkol sa netiquette para sa mga mag-aaral ng senior high. Maglagay ng hindi bababa sa walong tuntunin na may halimbawa, at banggitin ang Data Privacy Act at Cybercrime Prevention Act." }
            ]
        }
    ]
};
