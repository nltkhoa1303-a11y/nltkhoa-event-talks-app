from flask import Flask, render_template, jsonify, request
import urllib.request
import xml.etree.ElementTree as ET
from bs4 import BeautifulSoup
import time
import logging

# Set up logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
CACHE_DURATION = 600  # 10 minutes cache

# Global cache variables
_releases_cache = None
_last_fetch_time = 0

def fetch_and_parse_feed(force=False):
    global _releases_cache, _last_fetch_time
    
    current_time = time.time()
    if not force and _releases_cache is not None and (current_time - _last_fetch_time) < CACHE_DURATION:
        logger.info("Serving releases from cache.")
        return _releases_cache, False

    logger.info("Fetching fresh release notes from Google BQ RSS Feed...")
    try:
        req = urllib.request.Request(
            FEED_URL, 
            headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'}
        )
        with urllib.request.urlopen(req, timeout=15) as response:
            xml_data = response.read()
            
        root = ET.fromstring(xml_data)
        namespaces = {'atom': 'http://www.w3.org/2005/Atom'}
        entries = root.findall('atom:entry', namespaces)
        
        parsed_items = []
        
        for entry in entries:
            title_date = entry.find('atom:title', namespaces)
            title_date = title_date.text.strip() if title_date is not None else "Unknown Date"
            
            updated = entry.find('atom:updated', namespaces)
            updated_val = updated.text.strip() if updated is not None else ""
            
            id_elem = entry.find('atom:id', namespaces)
            id_val = id_elem.text.strip() if id_elem is not None else ""
            
            link_elem = entry.find('atom:link', namespaces)
            link_url = ""
            if link_elem is not None:
                link_url = link_elem.attrib.get('href', '').strip()
            if not link_url:
                # Fallback to the ID if it contains a URL
                if id_val.startswith("http"):
                    link_url = id_val
                else:
                    link_url = "https://cloud.google.com/bigquery/docs/release-notes"
            
            content_elem = entry.find('atom:content', namespaces)
            
            if content_elem is not None and content_elem.text:
                soup = BeautifulSoup(content_elem.text, 'html.parser')
                
                current_type = "Update"
                current_html_parts = []
                
                def save_item(item_type, html_parts):
                    if not html_parts:
                        return
                    
                    content_html = "".join(str(p) for p in html_parts).strip()
                    
                    # Process html to clean text for sharing/preview
                    temp_soup = BeautifulSoup(content_html, 'html.parser')
                    text_content = temp_soup.get_text(separator=' ').strip()
                    text_content = " ".join(text_content.split())
                    
                    # Create a unique, deterministic ID for each sub-item
                    sub_id = f"{id_val}#{item_type.lower()}-{len(parsed_items)}"
                    
                    parsed_items.append({
                        "id": sub_id,
                        "date": title_date,
                        "updated": updated_val,
                        "type": item_type,
                        "content_html": content_html,
                        "text_content": text_content,
                        "link": link_url
                    })
                
                for child in soup.children:
                    if child.name in ['h3', 'h4', 'h2']:
                        save_item(current_type, current_html_parts)
                        current_type = child.get_text().strip()
                        current_html_parts = []
                    else:
                        if child.name is not None or (isinstance(child, str) and child.strip()):
                            current_html_parts.append(child)
                
                # Save the last item block
                save_item(current_type, current_html_parts)
            else:
                # If there's no HTML content but we have an entry, add it as a general update
                parsed_items.append({
                    "id": id_val,
                    "date": title_date,
                    "updated": updated_val,
                    "type": "Update",
                    "content_html": f"<p>{title_date} Release Notes</p>",
                    "text_content": f"{title_date} Release Notes",
                    "link": link_url
                })
        
        _releases_cache = parsed_items
        _last_fetch_time = current_time
        logger.info(f"Successfully fetched and parsed {len(parsed_items)} items.")
        return parsed_items, True
        
    except Exception as e:
        logger.error(f"Error fetching/parsing feed: {str(e)}", exc_info=True)
        # Fall back to cache if available
        if _releases_cache is not None:
            logger.info("Failed to fetch feed, falling back to cache.")
            return _releases_cache, False
        raise e

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/releases')
def get_releases():
    force_refresh = request.args.get('refresh', 'false').lower() == 'true'
    try:
        releases, was_refreshed = fetch_and_parse_feed(force=force_refresh)
        return jsonify({
            "success": True,
            "refreshed": was_refreshed,
            "timestamp": time.strftime('%Y-%m-%d %H:%M:%S', time.localtime(_last_fetch_time)),
            "count": len(releases),
            "data": releases
        })
    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500

if __name__ == '__main__':
    # Prefetch on startup
    try:
        fetch_and_parse_feed()
    except Exception as e:
        logger.error("Could not prefetch release notes on startup. Will try again on request.")
    
    app.run(host='0.0.0.0', port=5000, debug=True)
