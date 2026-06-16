# BigQuery Release Notes Tracker & Twitter Publisher

A premium, modern web application that fetches, parses, segmentizes, and tracks official Google Cloud BigQuery release notes. It provides real-time search, category filtering, and an interactive Twitter/X preview composer to share updates easily.

---

## 🚀 Key Features

- **Granular Updates Segmentation**: The Python Flask backend parses Google's Atom XML feed and splits compound daily release entries into individual updates (Features, Fixes, Issues, Deprecations) for more focused reading.
- **Search & Filters**: Quick-action filters and a real-time keyword search box let you find relevant releases instantly.
- **Insight Metrics**: Interactive statistic panels show the distribution of features, fixes, and issues.
- **Twitter Composer & Preview Card**:
  - Automatically formats updates with emojis, summary snippets, hashtags (`#BigQuery #GCP`), and the official link.
  - Interactive preview box with a real-time 280-character counter.
  - Bypasses API key requirements by utilizing standard, privacy-friendly Twitter/X Web Intents.
- **Responsive Premium Theme**: Tailor-made dark mode with glassmorphic cards, Outfit/Plus Jakarta Sans typography, and fluid transitions.
- **Mobile Adaptability**: Auto-adjusting stacked grid with an overlay slide-in detail pane and custom back button navigation for mobile screen layouts.

---

## 📁 Repository Structure

```
├── app.py                # Flask Backend (Feed fetching, BeautifulSoup segmentizer, caching)
├── requirements.txt      # Python dependencies
├── templates/
│   └── index.html        # Front-end structure & Twitter Modal HTML
├── static/
│   ├── css/
│   │   └── style.css     # Premium dark theme HSL styles, animations, & responsiveness
│   └── js/
│       └── app.js        # State manager, filters, search, and Web Intents
└── README.md             # Project documentation
```

---

## 🛠️ Installation & Getting Started

### 1. Prerequisites
- Python 3.10+
- Git

### 2. Clone the Repository
```bash
git clone https://github.com/nltkhoa1303-a11y/nltkhoa-event-talks-app.git
cd nltkhoa-event-talks-app
```

### 3. Install Dependencies
It is recommended to run this inside a virtual environment:
```bash
# Create virtual environment
python -m venv venv

# Activate virtual environment
# On Windows:
venv\Scripts\activate
# On macOS/Linux:
source venv/bin/activate

# Install requirements
pip install -r requirements.txt
```

### 4. Run the Application
Start the Flask development server:
```bash
python app.py
```
Open your browser and navigate to **[http://127.0.0.1:5000](http://127.0.0.1:5000)**.

---

## ⚙️ Tech Stack

- **Backend**: Python, Flask, urllib, BeautifulSoup4
- **Frontend**: Vanilla HTML5, Vanilla CSS3 (HSL Variables, Grid, Flexbox), Vanilla Javascript (ES6+)
- **Design Elements**: Google Fonts, FontAwesome Icons

---

## 📝 License

This project is licensed under the MIT License.
