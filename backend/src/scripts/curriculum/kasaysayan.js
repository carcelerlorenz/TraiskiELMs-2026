// Pag-aaral ng Kasaysayan at Lipunang Pilipino (KASAYSAYAN): sa Filipino.
// Format: tingnan ang index.js.

export default {
    code: "KASAYSAYAN",
    // Handout headings in Filipino (handoutLabels.fil in ../handoutPdf.js).
    language: "fil",
    modules: [
        {
            title: "Kahulugan at mga Batis ng Kasaysayan",
            description: "Ano ang kasaysayan, mga primarya at sekundaryang batis, at pagsusuri ng batis",
            term: "1st Term",
            handout: {
                objectives: [
                    "maipaliwanag ang kahulugan at kahalagahan ng pag-aaral ng kasaysayan;",
                    "maihambing ang primarya at sekundaryang batis;",
                    "masuri ang isang batis gamit ang panlabas at panloob na kritisismo."
                ],
                content: [
                    ["h", "1. Ano ang kasaysayan?"],
                    ["p", "Ang kasaysayan ay ang pag-aaral ng nakaraan ng tao batay sa mga ebidensiya. Galing ang salitang 'kasaysayan' sa 'saysay', kaya ito ay salaysay na may saysay o kabuluhan. Tinutulungan tayo nitong maunawaan kung paano nabuo ang ating lipunan at pagkakakilanlan, at matuto mula sa mga nagawa at pagkakamali ng nakaraan."],
                    ["h", "2. Mga batis (sources)"],
                    ["table", {
                        widths: [0.25, 0.4, 0.35],
                        labels: true,
                        rows: [
                            ["Uri", "Kahulugan", "Halimbawa"],
                            ["Primarya", "Nilikha sa panahong pinag-aaralan o ng mismong nakasaksi", "Talaarawan, liham, opisyal na dokumento, larawan, artifact, panayam sa nakasaksi"],
                            ["Sekundarya", "Isinulat pagkatapos, batay sa mga primaryang batis", "Aklat-aralin, talambuhay na isinulat ng iba, artikulong pangkasaysayan"]
                        ]
                    }],
                    ["h", "3. Pagsusuri ng batis"],
                    ["term", "Panlabas na kritisismo", "Sinusuri kung tunay ang batis: petsa, materyales, sulat-kamay, at pinagmulan. Peke ba ito o orihinal?"],
                    ["term", "Panloob na kritisismo", "Sinusuri kung kapani-paniwala ang nilalaman: Sino ang sumulat at bakit? Nakasaksi ba siya? May kinikilingan ba?"],
                    ["h", "4. Halimbawa: ang Laguna Copperplate Inscription"],
                    ["p", "Natagpuan sa Laguna noong 1989 ang isang manipis na tansong plato na may petsang katumbas ng taong 900. Ito ang pinakamatandang kilalang nakasulat na dokumento sa Pilipinas, at ipinapakita nitong may sistema ng pagsulat, kalakalan, at pamahalaan na ang ating mga ninuno bago dumating ang mga Espanyol."],
                    ["note", "Ang mahusay na historyador ay naghahambing ng maraming batis bago magbuo ng konklusyon."]
                ],
                questions: [
                    "Saan nagmula ang salitang 'kasaysayan'?",
                    "Primarya o sekundarya ang talaarawan ng isang sundalo noong digmaan?",
                    "Ano ang sinusuri ng panloob na kritisismo?",
                    "Ano ang pinakamatandang kilalang nakasulat na dokumento sa Pilipinas?",
                    "Bakit kailangang ihambing ang maraming batis?"
                ],
                answers: [
                    "Sa salitang 'saysay', kaya ito ay salaysay na may kabuluhan.",
                    "Primarya.",
                    "Kung kapani-paniwala ang nilalaman: sino ang sumulat, bakit, at kung may kinikilingan.",
                    "Ang Laguna Copperplate Inscription (taong 900).",
                    "Upang masuri ang katotohanan at maiwasan ang kinikilingan ng iisang batis."
                ]
            },
            assignments: [
                { title: "Pagsusuri ng Primaryang Batis", rubric: [["Wastong paglalarawan ng batis", 6], ["Panlabas at panloob na kritisismo", 10], ["Konklusyon sa kahalagahan nito", 4]], instructions: "Pumili ng isang primaryang batis (halimbawa: lumang larawan ng pamilya, liham, sertipiko, o dokumentong makikita online mula sa National Archives o National Library). Ilarawan ito, suriin gamit ang panlabas at panloob na kritisismo, at ipaliwanag kung ano ang sinasabi nito tungkol sa nakaraan." },
                { title: "Kasaysayang Pampamilya", rubric: [["Panayam sa hindi bababa sa dalawang nakatatanda", 8], ["Timeline ng pamilya na may petsa", 8], ["Pagtukoy ng primarya at sekundaryang batis na ginamit", 4]], instructions: "Kapanayamin ang hindi bababa sa dalawang nakatatandang kamag-anak tungkol sa kasaysayan ng inyong pamilya. Gumawa ng timeline ng mahahalagang pangyayari na may petsa, at tukuyin kung alin sa mga ginamit mong batis ang primarya at alin ang sekundarya." }
            ]
        },
        {
            title: "Sinaunang Lipunang Pilipino",
            description: "Pamumuhay, pamahalaan, at kultura bago ang pananakop ng Espanya",
            term: "1st Term",
            handout: {
                objectives: [
                    "mailarawan ang barangay at ang mga uring panlipunan bago ang pananakop;",
                    "maipaliwanag ang kabuhayan, kalakalan, at paniniwala ng mga sinaunang Pilipino;",
                    "mapahalagahan ang mga ebidensiya ng mayamang kultura bago ang kolonyalismo."
                ],
                content: [
                    ["h", "1. Ang barangay"],
                    ["p", "Ang barangay ang pangunahing yunit ng pamayanan. Galing ang pangalan nito sa balangay, ang bangkang ginamit sa paglalakbay at kalakalan. Pinamumunuan ito ng datu, na tagapagpatupad ng batas, hukom, at pinuno sa digmaan."],
                    ["h", "2. Mga uring panlipunan (sa mga Tagalog)"],
                    ["table", {
                        widths: [0.25, 0.75],
                        labels: true,
                        rows: [
                            ["Uri", "Paglalarawan"],
                            ["Maginoo", "Ang datu at ang kaniyang pamilya."],
                            ["Maharlika", "Mga mandirigmang tumutulong sa datu."],
                            ["Timawa", "Malalayang tao na may sariling kabuhayan."],
                            ["Alipin", "Namamahay (may sariling bahay at naglilingkod paminsan-minsan) at sagigilid (nakatira sa bahay ng amo)."]
                        ]
                    }],
                    ["h", "3. Kabuhayan at kalakalan"],
                    ["p", "Nagsasaka, nangingisda, nagmimina ng ginto, at naghahabi ang mga sinaunang Pilipino. Nakikipagkalakalan sila sa mga Tsino, Hapon, Indian, at mga taga-Timog-Silangang Asya: ipinagpapalit ang ginto, perlas, at pagkit sa porselana, seda, at bakal. Ang mga balangay na natuklasan sa Butuan noong 1976 ay patunay ng kanilang husay sa paglalayag."],
                    ["h", "4. Kultura at paniniwala"],
                    ["p", "May sariling sistema ng pagsulat ang marami sa kanila, ang baybayin. Naniniwala sila sa mga anito at diwata, at may mga babaylan na namumuno sa ritwal at panggagamot. Ang Manunggul Jar mula sa Tabon Caves, Palawan, ay nagpapakita ng paniniwala sa paglalakbay ng kaluluwa sa kabilang buhay."],
                    ["note", "Bago dumating ang mga Espanyol, may sarili nang pamahalaan, batas, kalakalan, pagsulat, at sining ang mga Pilipino."]
                ],
                questions: [
                    "Saan nagmula ang salitang 'barangay'?",
                    "Ano ang pagkakaiba ng aliping namamahay at aliping sagigilid?",
                    "Ano ang ipinapakita ng mga balangay na natuklasan sa Butuan?",
                    "Ano ang baybayin?",
                    "Sino ang mga babaylan?"
                ],
                answers: [
                    "Sa balangay, ang bangkang ginamit sa paglalakbay at kalakalan.",
                    "May sariling bahay ang namamahay at naglilingkod paminsan-minsan; nakatira sa bahay ng amo ang sagigilid.",
                    "Ang husay ng mga sinaunang Pilipino sa paggawa ng bangka at paglalayag.",
                    "Isang sinaunang sistema ng pagsulat sa Pilipinas.",
                    "Mga pinunong panrelihiyon na namumuno sa ritwal at panggagamot."
                ]
            },
            assignments: [
                { title: "Paghahambing ng Lipunan Noon at Ngayon", rubric: [["Wastong paglalarawan ng sinaunang lipunan", 8], ["Makabuluhang paghahambing sa kasalukuyan", 8], ["Maayos na presentasyon", 4]], instructions: "Gumawa ng talahanayan na naghahambing sa sinaunang lipunang Pilipino at sa kasalukuyang lipunan sa limang aspekto: pamahalaan, uring panlipunan, kabuhayan, paniniwala, at edukasyon o pagsulat. Tapusin sa isang talatang nagpapaliwanag kung ano ang nagbago at ano ang nanatili." },
                { title: "Pagsulat sa Baybayin", rubric: [["Wastong pagsulat ng sampung salita at isang pangungusap", 10], ["Paliwanag ng kasaysayan ng baybayin na may sanggunian", 6], ["Kalinisan at pagkamalikhain", 4]], instructions: "Pag-aralan ang mga karakter ng baybayin. Isulat sa baybayin ang iyong pangalan, sampung salitang Filipino, at isang maikling pangungusap, kasama ang katumbas sa alpabetong Romano. Magdagdag ng maikling paliwanag tungkol sa kasaysayan ng baybayin at kung paano ito ginagamit ngayon, na may sanggunian." },
                { title: "Ulat sa Isang Arkeolohikal na Tuklas", rubric: [["Tumpak na impormasyon tungkol sa tuklas", 10], ["Paliwanag ng kahalagahan nito", 6], ["Larawan at sanggunian", 4]], instructions: "Pumili ng isang mahalagang arkeolohikal na tuklas sa Pilipinas (halimbawa: Laguna Copperplate Inscription, Manunggul Jar, mga balangay ng Butuan, o mga labi sa Callao Cave). Gumawa ng isang pahinang ulat: kailan at saan natagpuan, ano ito, at ano ang sinasabi nito tungkol sa ating mga ninuno. Maglagay ng larawan at sanggunian." }
            ]
        },
        {
            title: "Kolonyalismong Espanyol at mga Tugon ng mga Pilipino",
            description: "Pagdating ng mga Espanyol, mga patakarang kolonyal, at mga pag-aalsa",
            term: "2nd Term",
            handout: {
                objectives: [
                    "maisalaysay ang pagdating at pananakop ng mga Espanyol;",
                    "maipaliwanag ang mga patakarang kolonyal at ang epekto nito sa mga Pilipino;",
                    "masuri ang mga dahilan at bunga ng mga pag-aalsa laban sa Espanya."
                ],
                content: [
                    ["h", "1. Pagdating at pananakop"],
                    ["p", "Dumating ang ekspedisyon ni Fernando de Magallanes sa Visayas noong Marso 1521. Napatay si Magallanes sa Labanan sa Mactan noong Abril 27, 1521, sa pamumuno ni Lapulapu. Noong 1565, dumating si Miguel Lopez de Legazpi sa Cebu at sinimulan ang tuloy-tuloy na pananakop; ginawa niyang kabisera ang Maynila noong 1571."],
                    ["h", "2. Mga patakarang kolonyal"],
                    ["table", {
                        widths: [0.27, 0.73],
                        labels: true,
                        rows: [
                            ["Patakaran", "Kahulugan"],
                            ["Reduccion", "Paglilipat ng mga tao sa mga pueblo malapit sa simbahan upang mas madaling pamahalaan at turuan ng relihiyon."],
                            ["Encomienda", "Pagkakaloob sa isang Espanyol ng karapatang maningil ng buwis sa isang lugar."],
                            ["Tributo", "Buwis na binabayaran ng mga Pilipino, sa salapi o produkto."],
                            ["Polo y servicio", "Sapilitang paggawa ng mga lalaki sa mga proyekto ng pamahalaan, 40 araw bawat taon (binawasan sa 15 araw noong 1884)."],
                            ["Kalakalang Galyon", "Kalakalan sa pagitan ng Maynila at Acapulco, Mexico (1565 hanggang 1815)."]
                        ]
                    }],
                    ["h", "3. Mga pag-aalsa"],
                    ["term", "Pag-aalsa ni Dagohoy (Bohol, 1744-1829)", "Ang pinakamahabang pag-aalsa sa panahon ng Espanyol, nagsimula nang tanggihan ng isang pari ang Kristiyanong libing ng kapatid ni Francisco Dagohoy."],
                    ["term", "Pag-aalsa ni Diego at Gabriela Silang (Ilocos, 1762-1763)", "Laban sa pang-aabuso at sa buwis. Ipinagpatuloy ni Gabriela ang laban nang mapatay si Diego."],
                    ["term", "Pag-aalsa ni Hermano Pule (Tayabas, 1840-1841)", "Itinatag ni Apolinario de la Cruz ang Cofradia de San Jose matapos siyang tanggihan ng isang ordeng panrelihiyon dahil siya ay isang indio. Nang ipagbawal at salakayin ng pamahalaan ang kapatiran, nauwi ito sa pag-aalsa."],
                    ["note", "Karamihan sa mga pag-aalsa ay nabigo dahil sa kakulangan ng pagkakaisa ng mga Pilipino sa iba't ibang rehiyon, at dahil ginamit ng mga Espanyol ang mga Pilipino mula sa ibang lugar upang supilin ang mga ito."]
                ],
                questions: [
                    "Sino ang namuno sa Labanan sa Mactan at kailan ito naganap?",
                    "Ano ang polo y servicio?",
                    "Ano ang layunin ng reduccion?",
                    "Aling pag-aalsa ang pinakamahaba sa panahon ng Espanyol?",
                    "Ano ang pangunahing dahilan ng pagkabigo ng karamihan sa mga pag-aalsa?"
                ],
                answers: [
                    "Si Lapulapu, noong Abril 27, 1521.",
                    "Sapilitang paggawa ng mga lalaki sa mga proyekto ng pamahalaan, 40 araw bawat taon.",
                    "Ipunin ang mga tao sa mga pueblo upang mas madaling pamahalaan, singilin ng buwis, at turuan ng relihiyon.",
                    "Ang pag-aalsa ni Dagohoy sa Bohol (1744-1829).",
                    "Kakulangan ng pagkakaisa ng mga Pilipino sa iba't ibang rehiyon."
                ]
            },
            assignments: [
                { title: "Timeline ng Pananakop ng Espanya", rubric: [["Hindi bababa sa labindalawang wastong pangyayari at petsa", 12], ["Maikling paliwanag sa bawat isa", 5], ["Malinaw na disenyo", 3]], instructions: "Gumawa ng timeline mula 1521 hanggang 1872 na may hindi bababa sa labindalawang mahahalagang pangyayari (pagdating ng mga Espanyol, mga patakaran, mga pag-aalsa). Lagyan ng maikling paliwanag ang bawat isa." },
                { title: "Pagsusuri ng mga Patakarang Kolonyal", rubric: [["Wastong paliwanag ng limang patakaran", 10], ["Pagsusuri ng epekto sa mga Pilipino", 8], ["Sanggunian", 2]], instructions: "Ipaliwanag ang limang patakarang kolonyal sa handout at suriin ang epekto ng bawat isa sa pamumuhay ng mga Pilipino noon. Tukuyin din kung may naiwang bakas ang mga ito sa ating lipunan ngayon (halimbawa: ang plaza at simbahan sa gitna ng bayan)." }
            ]
        },
        {
            title: "Kilusang Propaganda at Himagsikang 1896",
            description: "Ang mga Propagandista, ang Katipunan, at ang Unang Republika",
            term: "2nd Term",
            handout: {
                objectives: [
                    "maipaliwanag ang mga dahilan ng pag-usbong ng nasyonalismong Pilipino;",
                    "maihambing ang layunin at paraan ng Kilusang Propaganda at ng Katipunan;",
                    "maisalaysay ang mahahalagang pangyayari mula 1896 hanggang 1899."
                ],
                content: [
                    ["h", "1. Pag-usbong ng nasyonalismo"],
                    ["p", "Nakatulong ang pagbubukas ng Suez Canal (1869) sa pagdating ng mga bagong ideya mula sa Europa. Noong Pebrero 17, 1872, binitay ang tatlong paring sina Mariano Gomez, Jose Burgos, at Jacinto Zamora (GomBurZa) matapos iugnay sa Pag-aalsa sa Cavite. Ang kanilang pagkamatay ay nagpaalab sa damdaming makabayan."],
                    ["h", "2. Ang Kilusang Propaganda"],
                    ["p", "Mapayapang humingi ng reporma ang mga ilustrado sa Espanya: pantay na karapatan, kinatawan sa Cortes ng Espanya, at mga paring Pilipino sa mga parokya. Inilathala nila ang La Solidaridad (1889). Isinulat ni Jose Rizal ang Noli Me Tangere (1887) at El Filibusterismo (1891). Itinatag ni Rizal ang La Liga Filipina noong Hulyo 3, 1892, at ipinatapon siya sa Dapitan."],
                    ["h", "3. Ang Katipunan at ang Himagsikan"],
                    ["table", {
                        widths: [0.27, 0.73],
                        labels: true,
                        rows: [
                            ["Petsa", "Pangyayari"],
                            ["Hulyo 7, 1892", "Itinatag ni Andres Bonifacio at ng iba pa ang Katipunan."],
                            ["Agosto 1896", "Natuklasan ang Katipunan; pinunit ng mga Katipunero ang kanilang sedula (Sigaw sa Pugad Lawin) at nagsimula ang Himagsikan."],
                            ["Disyembre 30, 1896", "Binaril si Jose Rizal sa Bagumbayan."],
                            ["Marso 22, 1897", "Kumbensiyon sa Tejeros; nahalal na pangulo si Emilio Aguinaldo."],
                            ["Mayo 10, 1897", "Pinatay si Andres Bonifacio."],
                            ["Hunyo 12, 1898", "Ipinahayag ang kalayaan sa Kawit, Cavite."],
                            ["Disyembre 10, 1898", "Kasunduan sa Paris: ipinagbili ng Espanya ang Pilipinas sa Estados Unidos sa halagang 20 milyong dolyar."],
                            ["Enero 23, 1899", "Pinasinayaan ang Unang Republika ng Pilipinas (Republika ng Malolos)."]
                        ]
                    }],
                    ["note", "Reporma ang hiniling ng Propaganda sa mapayapang paraan; kalayaan sa pamamagitan ng himagsikan ang layunin ng Katipunan."]
                ],
                questions: [
                    "Sino ang GomBurZa at kailan sila binitay?",
                    "Ano ang pangunahing pagkakaiba ng Kilusang Propaganda at ng Katipunan?",
                    "Kailan at saan ipinahayag ang kalayaan ng Pilipinas?",
                    "Ano ang itinakda ng Kasunduan sa Paris noong 1898?",
                    "Kailan pinasinayaan ang Unang Republika ng Pilipinas?"
                ],
                answers: [
                    "Sina Padre Mariano Gomez, Jose Burgos, at Jacinto Zamora; binitay noong Pebrero 17, 1872.",
                    "Mapayapang reporma ang hiling ng Propaganda; kalayaan sa pamamagitan ng himagsikan ang layunin ng Katipunan.",
                    "Noong Hunyo 12, 1898, sa Kawit, Cavite.",
                    "Ipinagbili ng Espanya ang Pilipinas sa Estados Unidos sa halagang 20 milyong dolyar.",
                    "Noong Enero 23, 1899, sa Malolos, Bulacan."
                ]
            },
            assignments: [
                { title: "Paghahambing ng Propaganda at Katipunan", rubric: [["Wastong paghahambing sa anim na aspekto", 12], ["Pagtatasa kung alin ang mas naging mabisa, na may katwiran", 8]], instructions: "Gumawa ng talahanayang naghahambing sa Kilusang Propaganda at sa Katipunan sa anim na aspekto: mga pinuno, kasapi, layunin, paraan, mga akda o babasahin, at kinahinatnan. Pagkatapos, sumulat ng isang talatang nagtatasa kung paano nagtulungan ang dalawa sa pagbuo ng bansa." },
                { title: "Liham Mula sa Isang Katipunero", rubric: [["Tumpak na detalye ng panahon at mga pangyayari", 10], ["Malikhain at makatotohanang pagsulat", 6], ["Wastong gramatika", 4]], instructions: "Isipin mong ikaw ay isang Katipunero noong 1896. Sumulat ng liham (300 hanggang 500 salita) sa iyong pamilya tungkol sa iyong pinaglalaban at sa mga pangyayaring nasaksihan mo. Dapat tumpak ang mga petsa, lugar, at pangyayaring babanggitin mo." },
                { title: "Pagsusuri ng Akda ni Rizal", rubric: [["Buod ng napiling kabanata o sanaysay", 6], ["Pagsusuri ng isyung panlipunang inilalarawan", 10], ["Kaugnayan sa kasalukuyan", 4]], instructions: "Pumili ng isang kabanata mula sa Noli Me Tangere o El Filibusterismo, o isang sanaysay ni Rizal. Ibuod ito, suriin ang isyung panlipunang inilalarawan nito noong panahon ng Espanyol, at ipaliwanag kung may katulad na isyu pa rin ngayon." }
            ]
        },
        {
            title: "Panahon ng mga Amerikano at Hapon",
            description: "Digmaang Pilipino-Amerikano, Komonwelt, at pananakop ng Hapon",
            term: "3rd Term",
            handout: {
                objectives: [
                    "maisalaysay ang Digmaang Pilipino-Amerikano at ang pamamahala ng Estados Unidos;",
                    "maipaliwanag ang mga pagbabago sa edukasyon at pamahalaan sa panahon ng Amerikano;",
                    "mailarawan ang buhay ng mga Pilipino sa panahon ng pananakop ng Hapon."
                ],
                content: [
                    ["h", "1. Digmaang Pilipino-Amerikano"],
                    ["p", "Nagsimula ang digmaan noong Pebrero 4, 1899. Nahuli si Emilio Aguinaldo sa Palanan, Isabela, noong Marso 23, 1901, ngunit nagpatuloy ang paglaban ng ilang pinuno gaya nina Macario Sakay at Miguel Malvar."],
                    ["h", "2. Pamamahala ng Estados Unidos"],
                    ["table", {
                        widths: [0.27, 0.73],
                        labels: true,
                        rows: [
                            ["Taon", "Pangyayari"],
                            ["1901", "Dumating ang mga Thomasite, mga gurong Amerikano; lumaganap ang pampublikong edukasyon at ang wikang Ingles."],
                            ["1907", "Binuksan ang Asamblea ng Pilipinas, ang unang halal na lehislatura."],
                            ["1934", "Batas Tydings-McDuffie: nangako ng kalayaan pagkatapos ng sampung taon ng Komonwelt."],
                            ["Nobyembre 15, 1935", "Pinasinayaan ang Pamahalaang Komonwelt; si Manuel L. Quezon ang pangulo."]
                        ]
                    }],
                    ["h", "3. Pananakop ng Hapon"],
                    ["p", "Sinalakay ng Hapon ang Pilipinas noong Disyembre 8, 1941. Bumagsak ang Bataan noong Abril 9, 1942, at sinundan ito ng Death March; bumagsak ang Corregidor noong Mayo 6, 1942. Naghirap ang mga Pilipino sa kakulangan ng pagkain, sa pang-aabuso ng mga sundalo, at sa walang-halagang 'Mickey Mouse money'. Lumaban ang mga gerilya sa iba't ibang lugar."],
                    ["p", "Lumapag sa Leyte ang mga puwersa ni Heneral Douglas MacArthur noong Oktubre 20, 1944. Natapos ang digmaan noong 1945."],
                    ["h", "4. Kalayaan"],
                    ["p", "Kinilala ng Estados Unidos ang kalayaan ng Pilipinas noong Hulyo 4, 1946, at si Manuel Roxas ang naging unang pangulo ng Ikatlong Republika. Noong 1962, inilipat ni Pangulong Diosdado Macapagal ang pagdiriwang ng Araw ng Kalayaan sa Hunyo 12."],
                    ["note", "Malalim ang naging epekto ng edukasyong Amerikano: lumaganap ang pampublikong paaralan at ang wikang Ingles, na hanggang ngayon ay ginagamit sa pamahalaan, negosyo, at paaralan."]
                ],
                questions: [
                    "Kailan nagsimula ang Digmaang Pilipino-Amerikano?",
                    "Sino ang mga Thomasite?",
                    "Ano ang itinakda ng Batas Tydings-McDuffie?",
                    "Kailan bumagsak ang Bataan?",
                    "Bakit Hunyo 12 at hindi Hulyo 4 ang Araw ng Kalayaan ngayon?"
                ],
                answers: [
                    "Noong Pebrero 4, 1899.",
                    "Mga gurong Amerikano na dumating noong 1901 upang magturo sa mga pampublikong paaralan.",
                    "Isang Komonwelt sa loob ng sampung taon, kasunod ang kalayaan.",
                    "Noong Abril 9, 1942.",
                    "Inilipat ito ni Pangulong Macapagal noong 1962 upang alalahanin ang pagpapahayag ng kalayaan sa Kawit noong Hunyo 12, 1898."
                ]
            },
            assignments: [
                { title: "Pamana ng Panahon ng Amerikano", rubric: [["Limang pamana na may tumpak na paliwanag", 10], ["Pagtatasa ng mabuti at hindi mabuting epekto", 8], ["Sanggunian", 2]], instructions: "Tukuyin ang limang pamana ng panahon ng Amerikano na makikita pa rin ngayon (sa edukasyon, pamahalaan, wika, kultura, o imprastraktura). Ipaliwanag ang pinagmulan ng bawat isa at suriin ang mabuti at hindi mabuting epekto nito sa mga Pilipino." },
                { title: "Panayam: Mga Kuwento ng Digmaan", rubric: [["Panayam o pagbasa ng primaryang batis", 8], ["Pag-uugnay sa mga pangyayaring pangkasaysayan", 8], ["Repleksiyon", 4]], instructions: "Kapanayamin ang isang nakatatandang kamag-anak tungkol sa mga kuwentong narinig nila tungkol sa Ikalawang Digmaang Pandaigdig sa inyong lugar. Kung walang makakapanayam, magbasa ng isang tala ng nakasaksi mula sa mapagkakatiwalaang sanggunian. Isulat ang mga kuwento, iugnay sa mga pangyayari sa handout, at tapusin sa repleksiyon." },
                { title: "Infographic ng Ikalawang Digmaang Pandaigdig sa Pilipinas", rubric: [["Tumpak na mga petsa at pangyayari mula 1941 hanggang 1946", 10], ["Malinaw at kaakit-akit na disenyo", 6], ["Sanggunian", 4]], instructions: "Gumawa ng isang pahinang infographic tungkol sa Ikalawang Digmaang Pandaigdig sa Pilipinas, mula sa pagsalakay ng Hapon noong 1941 hanggang sa kalayaan noong 1946. Isama ang hindi bababa sa walong pangyayari na may petsa at banggitin ang mga sanggunian." }
            ]
        },
        {
            title: "Lipunan at Pagkamamamayan sa Kasalukuyan",
            description: "Batas Militar, EDSA, ang Saligang Batas ng 1987, at aktibong pagkamamamayan",
            term: "3rd Term",
            handout: {
                objectives: [
                    "maipaliwanag ang mga pangyayari sa panahon ng Batas Militar at ng EDSA People Power;",
                    "matukoy ang mga karapatan at tungkulin ng mamamayan ayon sa Saligang Batas ng 1987;",
                    "makilahok bilang aktibong mamamayan sa paglutas ng mga isyung panlipunan."
                ],
                content: [
                    ["h", "1. Batas Militar at EDSA"],
                    ["p", "Isinailalim ni Pangulong Ferdinand E. Marcos ang buong bansa sa Batas Militar sa bisa ng Proklamasyon Blg. 1081, na may petsang Setyembre 21, 1972. Isinara ang Kongreso at ilang pahayagan, at maraming kritiko ang ikinulong. Pinaslang si Benigno 'Ninoy' Aquino Jr. noong Agosto 21, 1983. Noong Pebrero 22 hanggang 25, 1986, nagtipon ang milyun-milyong Pilipino sa EDSA sa mapayapang People Power Revolution, at nanumpa bilang pangulo si Corazon C. Aquino."],
                    ["h", "2. Ang Saligang Batas ng 1987"],
                    ["p", "Pinagtibay ito ng mga mamamayan sa isang plebisito noong Pebrero 2, 1987. Ilan sa mahahalagang bahagi:"],
                    ["table", {
                        widths: [0.25, 0.75],
                        labels: true,
                        rows: [
                            ["Artikulo", "Nilalaman"],
                            ["Artikulo III", "Katipunan ng mga Karapatan (Bill of Rights): karapatan sa buhay, kalayaan sa pananalita, relihiyon, at pagtitipon, at karapatan ng nasasakdal."],
                            ["Artikulo IV", "Pagkamamamayan: sino ang mamamayang Pilipino."],
                            ["Artikulo V", "Karapatan sa pagboto: mamamayang may edad na 18 pataas na nakatira sa Pilipinas nang hindi bababa sa isang taon at sa lugar na pagbobotohan nang hindi bababa sa anim na buwan bago ang halalan."]
                        ]
                    }],
                    ["h", "3. Aktibong pagkamamamayan"],
                    ["p", "Kasama ng mga karapatan ang mga tungkulin: sumunod sa batas, magbayad ng buwis, bumoto nang may kaalaman, igalang ang karapatan ng iba, at pangalagaan ang kapaligiran. Maaaring makilahok ang kabataan sa Sangguniang Kabataan, sa mga proyekto sa komunidad, at sa responsableng paggamit ng social media upang ipahayag ang kanilang saloobin."],
                    ["note", "Ang pag-aaral ng kasaysayan ay paghahanda sa pagkamamamayan: ang mamamayang may alam sa nakaraan ay mas handang ipagtanggol ang demokrasya."]
                ],
                questions: [
                    "Anong proklamasyon ang nagsailalim sa bansa sa Batas Militar, at ano ang petsa nito?",
                    "Kailan naganap ang EDSA People Power Revolution?",
                    "Anong artikulo ng Saligang Batas ng 1987 ang Katipunan ng mga Karapatan?",
                    "Ilang taon ang pinakamababang edad upang makaboto?",
                    "Magbigay ng dalawang tungkulin ng isang mamamayan."
                ],
                answers: [
                    "Proklamasyon Blg. 1081, may petsang Setyembre 21, 1972.",
                    "Pebrero 22 hanggang 25, 1986.",
                    "Artikulo III.",
                    "18 taong gulang.",
                    "Alinmang dalawa: sumunod sa batas, magbayad ng buwis, bumoto nang may kaalaman, igalang ang karapatan ng iba, pangalagaan ang kapaligiran."
                ]
            },
            assignments: [
                { title: "Pagsusuri ng Katipunan ng mga Karapatan", rubric: [["Wastong paliwanag ng limang seksiyon ng Artikulo III", 10], ["Angkop na halimbawa sa kasalukuyan", 8], ["Sanggunian", 2]], instructions: "Pumili ng limang seksiyon ng Artikulo III (Katipunan ng mga Karapatan) ng Saligang Batas ng 1987. Para sa bawat isa, sipiin ang seksiyon, ipaliwanag ito sa sariling salita, at magbigay ng halimbawang sitwasyon ngayon kung saan ito mahalaga. Gamitin ang opisyal na teksto mula sa Official Gazette." },
                { title: "Proyektong Pangkomunidad na Plano", rubric: [["Malinaw na isyu at layunin", 6], ["Makatotohanang plano ng gawain", 10], ["Paraan ng pagsukat ng tagumpay", 4]], instructions: "Tumukoy ng isang isyung panlipunan sa inyong barangay (halimbawa: basura, kaligtasan sa daan, o kakulangan sa aklatan). Gumawa ng plano ng isang proyektong maaaring isagawa ng kabataan: layunin, mga gagawin, kakailanganin, iskedyul, mga katuwang (halimbawa: Sangguniang Kabataan), at kung paano susukatin ang tagumpay." },
                { title: "Sanaysay: Aral ng Kasaysayan sa Aking Henerasyon", rubric: [["Malinaw na tesis", 4], ["Tumpak na paggamit ng hindi bababa sa tatlong pangyayaring pangkasaysayan", 10], ["Kaugnayan sa kasalukuyan at sa sarili", 6]], instructions: "Sumulat ng sanaysay (500 hanggang 700 salita) tungkol sa kung anong aral mula sa kasaysayan ng Pilipinas ang pinakamahalaga para sa iyong henerasyon. Gumamit ng hindi bababa sa tatlong tumpak na pangyayaring pangkasaysayan bilang patunay." }
            ]
        }
    ]
};
