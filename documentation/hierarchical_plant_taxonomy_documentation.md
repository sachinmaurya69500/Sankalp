# 🌿 Sankalp 100K: Hierarchical Plant Taxonomy & Cascading Form Documentation

This document summarizes the complete upgrade to the **Sankalp 100K Volunteer Registration Form (`index.html`)**, implementing hierarchical botanical categorization, cascading dropdown menus, and multi-name plant representation across both the application UI and the generated **Prashasti Patra (प्रशस्ति पत्र)** certificates.

---

## 1. Architectural Overview & Taxonomy Structure

The registration form now divides all plantation entries into **Two Primary Categories**, each cascading dynamically into specialized **Subcategories**, followed by rich **Trilingual Multi-Name Plant Options** (Hindi Name — English Common Name [Botanical Latin Name]):

```mermaid
graph TD
    Root["संकल्प 100K वृक्षारोपण वर्गीकरण"] --> Cat1["1. मौसमी पौधे (Seasonal Plants) 🌱"]
    Root --> Cat2["2. वार्षिक एवं बहुवर्षीय वृक्ष (Annual & Perennial Trees) 🌳"]

    Cat1 --> S1["मौसमी फूल एवं सजावटी पौधे"]
    Cat1 --> S2["औषधीय जड़ी-बूटी व सुगंधित पौधे"]
    Cat1 --> S3["सब्जियां एवं लताएं / बेलें"]

    S1 --> P1["गेंदा, गुलाब, डहलिया, पिटूनिया, सूरजमुखी, गुलदाउदी, जीनिया, अन्य..."]
    S2 --> P2["तुलसी, पुदीना, धनिया, मेथी, अश्वगंधा, लेमनग्रास, अन्य..."]
    S3 --> P3["टमाटर, बैंगन, हरी मिर्च, लौकी, करेला, तोरई, अन्य..."]

    Cat2 --> A1["पवित्र एवं विशाल छायादार वृक्ष"]
    Cat2 --> A2["फलदार वृक्ष (अमृत फल)"]
    Cat2 --> A3["आयुर्वेदिक एवं औषधीय वृक्ष"]
    Cat2 --> A4["इमारती एवं शोभाकारी वृक्ष"]

    A1 --> T1["पीपल, बरगद / वटवृक्ष, नीम, पाकड़, गूलर, कदम, अन्य..."]
    A2 --> T2["आम, आंवला, जामुन, अमरूद, बेलपत्र, अनार, अन्य..."]
    A3 --> T3["अर्जुन, हरड़, बहेड़ा, सहजन (मोरिंगा), गिलोय, पारिजात, अन्य..."]
    A4 --> T4["गुलमोहर, अमलतास, पलाश, शीशम, सागौन, सीता अशोक, अन्य..."]
```

---

## 2. Dropdown Hierarchy & Multi-Name Convention

Every plant item in the third dropdown menu presents multiple standardized names:
$$\text{Option Label} = \text{[Hindi Name]} \text{ — } \text{[English Name]} \text{ (}\text{[Botanical Latin Name]}\text{)}$$

### Primary Category 1: मौसमी पौधे (Seasonal Plants)
| Subcategory | Example Plant Selection (Trilingual Multi-Name) | Botanical Classification |
|---|---|---|
| **मौसमी फूल एवं सजावटी** | 🌼 गेंदा — Marigold (*Tagetes erecta*) | Asteraceae |
| | 🌹 गुलाब — Rose / Desi Gulab (*Rosa indica*) | Rosaceae |
| | 🌺 डहलिया — Dahlia (*Dahlia pinnata*) | Asteraceae |
| | 🌻 सूरजमुखी — Sunflower (*Helianthus annuus*) | Asteraceae |
| **औषधीय जड़ी-बूटी** | 🌿 तुलसी (श्याम/राम) — Holy Basil / Tulsi (*Ocimum tenuiflorum*) | Lamiaceae |
| | 🍃 पुदीना — Spearmint / Mint (*Mentha spicata*) | Lamiaceae |
| | 🌾 अश्वगंधा — Ashwagandha / Indian Ginseng (*Withania somnifera*) | Solanaceae |
| **सब्जियां एवं लताएं** | 🍅 टमाटर — Tomato (*Solanum lycopersicum*) | Solanaceae |
| | 🥒 लौकी / घिया — Bottle Gourd (*Lagenaria siceraria*) | Cucurbitaceae |
| | 🥬 करेला — Bitter Gourd (*Momordica charantia*) | Cucurbitaceae |

### Primary Category 2: वार्षिक एवं बहुवर्षीय वृक्ष (Annual & Perennials)
| Subcategory | Example Plant Selection (Trilingual Multi-Name) | Botanical Classification |
|---|---|---|
| **पवित्र एवं छायादार वृक्ष** | 🌿 पीपल (अश्वत्थ) — Peepal / Sacred Fig (*Ficus religiosa*) | Moraceae |
| | 🌳 बरगद / वटवृक्ष — Banyan Tree (*Ficus benghalensis*) | Moraceae |
| | 🍃 नीम (अमृता) — Neem / Indian Lilac (*Azadirachta indica*) | Meliaceae |
| | 🍂 गूलर (उदुम्बर) — Cluster Fig / Gular (*Ficus racemosa*) | Moraceae |
| **फलदार वृक्ष (अमृत फल)** | 🥭 आम (रसाल) — Mango (*Mangifera indica*) | Anacardiaceae |
| | 🫒 आंवला (धात्री) — Indian Gooseberry / Amla (*Phyllanthus emblica*) | Phyllanthaceae |
| | 🫐 जामुन — Black Plum / Jamun (*Syzygium cumini*) | Myrtaceae |
| | 🍏 बेलपत्र / बिल्व — Wood Apple / Bael (*Aegle marmelos*) | Rutaceae |
| **आयुर्वेदिक एवं औषधीय** | 🌲 अर्जुन — Arjuna / White Marudah (*Terminalia arjuna*) | Combretaceae |
| | 🌱 हरड़ (हरीतकी) — Chebulic Myrobalan (*Terminalia chebula*) | Combretaceae |
| | 🌿 सहजन (मोरिंगा) — Drumstick / Moringa (*Moringa oleifera*) | Moringaceae |
| | 🌸 पारिजात / हरसिंगार — Night Jasmine (*Nyctanthes arbor-tristis*) | Oleaceae |
| **इमारती एवं शोभाकारी** | 🌺 गुलमोहर — Royal Poinciana (*Delonix regia*) | Fabaceae |
| | 🌼 अमलतास (स्वर्ण वृक्ष) — Golden Shower (*Cassia fistula*) | Fabaceae |
| | 🔥 पलाश / टेसू — Flame of the Forest (*Butea monosperma*) | Fabaceae |
| | 🌴 सीता अशोक — Sita Ashok (*Saraca asoca*) | Fabaceae |

---

## 3. UI Component Architecture in Form (Card 2)

```html
<!-- 3-Tier Cascading Dropdowns -->
<select id="input-plant-category" onchange="onCategoryChange(this.value)">
    <!-- Seasonal vs Annual -->
</select>

<select id="input-plant-subcategory" onchange="onSubcategoryChange(this.value)">
    <!-- Dynamic subcategories based on chosen category -->
</select>

<select id="input-plant-name" onchange="onPlantNameChange(this.value)">
    <!-- Populated with [Hindi] — [English] ([Botanical]) -->
</select>

<!-- Real-time Selected Plant Information Badge -->
<div id="plant-selected-preview">
    <!-- Emoji, Hindi name, English name, Latin Botanical name in italics, category badge -->
</div>

<!-- Custom Free-Text Input (revealed when 'Custom / अन्य' is selected) -->
<div id="custom-species-box" class="hidden">
    <input type="text" id="input-custom-species" placeholder="पौधे का नाम लिखें...">
</div>
```

---

## 4. Verification & Live Evidence

````carousel
![Annual Tree Selection with Multi-Name Dropdown](/home/aman-/.gemini/antigravity/brain/84695a1b-0f45-4213-90a1-1afe72cb8e78/dropdowns_annual_selection.png)
<!-- slide -->
![Seasonal Plant Selection with Multi-Name Dropdown](/home/aman-/.gemini/antigravity/brain/84695a1b-0f45-4213-90a1-1afe72cb8e78/dropdowns_seasonal_selection.png)
<!-- slide -->
![Prashasti Patra Certificate with Multi-Name Botanical String](/home/aman-/.gemini/antigravity/brain/84695a1b-0f45-4213-90a1-1afe72cb8e78/certificate_with_multiname_plant.png)
````

1. **Annual Selection View**: Demonstrates selection of `वार्षिक एवं बहुवर्षीय वृक्ष`, subcategory `पवित्र एवं विशाल छायादार वृक्ष`, and plant `पीपल (अश्वत्थ) — Peepal / Sacred Fig (Ficus religiosa)`.
2. **Seasonal Selection View**: Demonstrates instant live switching to `मौसमी पौधे`, subcategory `औषधीय जड़ी-बूटी व सुगंधित पौधे`, and plant `तुलसी (श्याम/राम) — Holy Basil / Tulsi (Ocimum tenuiflorum)`.
3. **Prashasti Patra Output**: Demonstrates successful registration by volunteer "आचार्य विद्याधर" rendering the multi-name string:
   $$\text{प्रजाति: तुलसी (श्याम/राम) — Holy Basil / Tulsi (Ocimum tenuiflorum) • टैग ID: SNK-2026-STK-042856}$$
