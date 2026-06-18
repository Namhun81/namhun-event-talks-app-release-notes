import os
import re
from datetime import datetime
import xml.etree.ElementTree as ET
import requests
from bs4 import BeautifulSoup
from flask import Flask, jsonify, render_template, request

app = Flask(__name__)

# Feed URL
FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

def clean_type(type_str):
    """Normalize release note type (e.g. 'feature', 'changed', 'deprecation')"""
    type_str = type_str.lower().strip()
    if 'feature' in type_str:
        return 'feature'
    elif 'change' in type_str:
        return 'changed'
    elif 'deprecat' in type_str:
        return 'deprecation'
    elif 'fix' in type_str or 'resolve' in type_str:
        return 'fixed'
    elif 'break' in type_str:
        return 'breaking'
    else:
        return 'info'

def parse_xml_feed():
    try:
        response = requests.get(FEED_URL, timeout=15)
        response.raise_for_status()
    except Exception as e:
        return {"error": f"Failed to retrieve feed: {str(e)}"}

    try:
        root = ET.fromstring(response.content)
        ns = {'atom': 'http://www.w3.org/2005/Atom'}

        feed_title_node = root.find('atom:title', ns)
        feed_title = feed_title_node.text if feed_title_node is not None else "BigQuery Release Notes"

        feed_updated_node = root.find('atom:updated', ns)
        feed_updated = feed_updated_node.text if feed_updated_node is not None else ""

        entries = []
        for entry_node in root.findall('atom:entry', ns):
            title_node = entry_node.find('atom:title', ns)
            updated_node = entry_node.find('atom:updated', ns)
            id_node = entry_node.find('atom:id', ns)
            content_node = entry_node.find('atom:content', ns)

            title = title_node.text if title_node is not None else ""
            updated_str = updated_node.text if updated_node is not None else ""
            id_val = id_node.text if id_node is not None else ""
            content_html = content_node.text if content_node is not None else ""

            # Format the entry date
            date_display = updated_str
            if updated_str:
                try:
                    # Parse ISO 8601 (e.g., 2026-06-17T10:00:00Z)
                    dt_str = updated_str.replace('Z', '+00:00')
                    dt = datetime.fromisoformat(dt_str)
                    date_display = dt.strftime('%B %d, %Y')
                except Exception:
                    pass

            soup = BeautifulSoup(content_html, 'html.parser')
            
            # Find specific release note sections.
            # In GCP feeds, sections are usually styled like <section class="release-noteFeature"> etc.
            sections = soup.find_all(lambda tag: tag.name in ['section', 'div'] and tag.has_attr('class') and any('release-note' in c for c in tag['class']))
            
            parsed_items = []
            if sections:
                for sec in sections:
                    # Determine item type from the class
                    item_type = "info"
                    for cls in sec['class']:
                        if cls.startswith('release-note'):
                            item_type = cls.replace('release-note', '')
                            break
                    
                    # Extract header (e.g. Feature, Deprecation, Changed, Resolved)
                    header = sec.find(['h3', 'h4'])
                    header_text = header.text.strip() if header else item_type
                    
                    # Remove the header element to keep description content clean
                    if header:
                        header.decompose()
                    
                    # Extract clean HTML content and text
                    desc_html = str(sec).strip()
                    desc_text = sec.get_text().strip()
                    
                    parsed_items.append({
                        'type': clean_type(item_type),
                        'type_label': header_text,
                        'content_html': desc_html,
                        'content_text': desc_text
                    })
            else:
                # If no structured sections, split by h3/h4 headers if present
                current_type_label = "Info"
                current_html = []
                
                # Using contents to iterate through all children (including tags and text nodes)
                for child in list(soup.contents):
                    if child.name in ['h3', 'h4']:
                        if current_html:
                            # Save previous section
                            html_str = "".join(str(c) for c in current_html).strip()
                            soup_temp = BeautifulSoup(html_str, 'html.parser')
                            text_str = soup_temp.get_text().strip()
                            if text_str:
                                parsed_items.append({
                                    'type': clean_type(current_type_label),
                                    'type_label': current_type_label,
                                    'content_html': html_str,
                                    'content_text': text_str
                                })
                        current_type_label = child.get_text().strip()
                        current_html = []
                    else:
                        current_html.append(child)
                
                # Append the final item
                if current_html:
                    html_str = "".join(str(c) for c in current_html).strip()
                    soup_temp = BeautifulSoup(html_str, 'html.parser')
                    text_str = soup_temp.get_text().strip()
                    if text_str:
                        parsed_items.append({
                            'type': clean_type(current_type_label),
                            'type_label': current_type_label,
                            'content_html': html_str,
                            'content_text': text_str
                        })

            # If no items were parsed, fall back to representing the entire content as a single item
            if not parsed_items and content_html.strip():
                # Try to guess a label from title
                label = "Update"
                for term in ["Feature", "Change", "Deprecation", "Fix", "Resolve"]:
                    if term.lower() in title.lower():
                        label = term
                        break
                
                parsed_items.append({
                    'type': clean_type(label),
                    'type_label': label,
                    'content_html': content_html,
                    'content_text': soup.get_text().strip()
                })

            entries.append({
                'title': title,
                'date': date_display,
                'raw_date': updated_str,
                'id': id_val,
                'raw_content': content_html,
                'items': parsed_items
            })

        return {
            'title': feed_title,
            'updated': feed_updated,
            'entries': entries
        }
    except Exception as e:
        return {"error": f"Error parsing release notes feed XML: {str(e)}"}

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/release-notes')
def get_release_notes():
    data = parse_xml_feed()
    return jsonify(data)

if __name__ == '__main__':
    # Run the server on port 5000
    app.run(debug=True, host='127.0.0.1', port=5000)
