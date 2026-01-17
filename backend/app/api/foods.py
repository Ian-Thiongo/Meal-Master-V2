"""
Food search and recommendation routes using USDA API + Kenya Local Foods

FIXES APPLIED:
1. Case-insensitive search: Both query and food names are lowercased before comparison
2. Also searches in food category/tags for better results
"""

import requests
import random
import json
import os
from flask import Blueprint, request, jsonify, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.config import Config
from app.models import db, User

food_bp = Blueprint('food', __name__)

USDA_BASE_URL = "https://api.nal.usda.gov/fdc/v1"

# Load Kenya foods at startup
KENYA_FOODS = []
kenya_foods_path = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), 'data', 'kenya_foods_clean.json')
print(f"Looking for Kenya foods at: {kenya_foods_path}")
if os.path.exists(kenya_foods_path):
    try:
        with open(kenya_foods_path, 'r', encoding='utf-8') as f:
            KENYA_FOODS = json.load(f)
        print(f"✓ Loaded {len(KENYA_FOODS)} Kenya foods")
    except Exception as e:
        print(f"Error loading Kenya foods: {e}")
else:
    print(f"✗ Kenya foods file not found at {kenya_foods_path}")


def search_kenya_foods(query, limit=25):
    """
    Search Kenya local foods database.
    
    FIX: Case-insensitive search by lowercasing both query and food names.
    Now "ugali", "Ugali", and "UGALI" will all find the same results.
    """
    # Normalize query: lowercase and strip whitespace
    query_lower = query.lower().strip()
    results = []
    
    for food in KENYA_FOODS:
        # Get food name and normalize to lowercase
        name = food.get('name', '')
        name_lower = name.lower()
        
        # Also check category/tags if available
        category = food.get('category', '').lower()
        tags = ' '.join(food.get('tags', [])).lower() if food.get('tags') else ''
        
        # Check if query matches name, category, or tags (case-insensitive)
        if query_lower in name_lower or query_lower in category or query_lower in tags:
            nutrients = food.get('nutrients', {})
            results.append({
                'fdcId': food.get('code'),
                'code': food.get('code'),
                'description': food.get('name'),  # Keep original case for display
                'name': food.get('name'),
                'brandOwner': 'Kenya Local',
                'category': food.get('category', 'Local Food'),
                'calories': nutrients.get('Energy_kcal', 0),
                'protein': nutrients.get('Protein_g', 0),
                'carbs': nutrients.get('Carbohydrate_g', 0),
                'fat': nutrients.get('Fat_g', 0),
                'fiber': nutrients.get('Fiber_g', 0),
                'nutrients': nutrients,
                'source': 'kenya_local',
                'is_verified': food.get('is_verified', True)
            })
            
            if len(results) >= limit:
                break
    
    return results


def search_usda_foods(query, page_size=25):
    """Search USDA database for foods"""
    api_key = getattr(Config, 'USDA_API_KEY', None) or os.getenv('USDA_API_KEY', '')
    
    if not api_key or api_key == 'YOUR_KEY_HERE':
        print("USDA API key not configured")
        return None
    
    url = f"{USDA_BASE_URL}/foods/search"
    params = {
        "api_key": api_key,
        "query": query,
        "pageSize": page_size,
    }
    
    try:
        response = requests.get(url, params=params, timeout=10)
        response.raise_for_status()
        return response.json()
    except requests.RequestException as e:
        print(f"USDA API error: {e}")
        return None


def extract_nutrients(food_data):
    """Extract key nutrients from USDA food data"""
    nutrients = {
        'calories': 0,
        'protein': 0,
        'carbs': 0,
        'fat': 0,
        'fiber': 0,
    }
    
    nutrient_mapping = {
        'Energy': 'calories',
        'Protein': 'protein',
        'Carbohydrate, by difference': 'carbs',
        'Total lipid (fat)': 'fat',
        'Fiber, total dietary': 'fiber',
    }
    
    food_nutrients = food_data.get('foodNutrients', [])
    
    for nutrient in food_nutrients:
        nutrient_name = nutrient.get('nutrientName', '')
        for key, value in nutrient_mapping.items():
            if key in nutrient_name:
                nutrients[value] = nutrient.get('value', 0)
                break
    
    return nutrients


@food_bp.route('/search', methods=['GET'])
@jwt_required()
def search_foods():
    """
    Search foods from Kenya database and USDA.
    
    Query params:
    - q: Search query (required, min 2 chars)
    - kenya_only: If 'true', only search Kenya foods
    - limit: Max results (default 25)
    
    FIX: Search is now case-insensitive for Kenya foods.
    """
    query = request.args.get('q', '').strip()
    kenya_only = request.args.get('kenya_only', 'false').lower() == 'true'
    limit = int(request.args.get('limit', 25))
    
    if len(query) < 2:
        return jsonify({'results': [], 'foods': [], 'total': 0})
    
    all_results = []
    
    # Search Kenya foods first (case-insensitive)
    kenya_results = search_kenya_foods(query, limit)
    all_results.extend(kenya_results)
    
    # Log search for debugging
    current_app.logger.info(f"Kenya search for '{query}': {len(kenya_results)} results (case-insensitive)")
    
    # If not kenya_only and need more results, search USDA
    if not kenya_only and len(all_results) < limit:
        usda_data = search_usda_foods(query, limit - len(all_results))
        
        if usda_data and 'foods' in usda_data:
            for food in usda_data['foods']:
                nutrients = extract_nutrients(food)
                all_results.append({
                    'fdcId': food.get('fdcId'),
                    'code': str(food.get('fdcId')),
                    'description': food.get('description', ''),
                    'name': food.get('description', ''),
                    'brandOwner': food.get('brandOwner', ''),
                    'category': food.get('foodCategory', ''),
                    'calories': nutrients['calories'],
                    'protein': nutrients['protein'],
                    'carbs': nutrients['carbs'],
                    'fat': nutrients['fat'],
                    'fiber': nutrients['fiber'],
                    'nutrients': {
                        'Energy_kcal': nutrients['calories'],
                        'Protein_g': nutrients['protein'],
                        'Carbohydrate_g': nutrients['carbs'],
                        'Fat_g': nutrients['fat'],
                        'Fiber_g': nutrients['fiber']
                    },
                    'source': 'usda',
                    'is_verified': True
                })
    
    all_results = all_results[:limit]
    
    return jsonify({
        'results': all_results,
        'foods': all_results,
        'total': len(all_results),
        'query': query,
        'kenya_count': len([r for r in all_results if r.get('source') == 'kenya_local'])
    })


@food_bp.route('/details/<fdc_id>', methods=['GET'])
@jwt_required()
def food_details(fdc_id):
    """Get detailed nutrition info for a specific food"""
    # Check Kenya foods first (case-insensitive code match)
    fdc_id_lower = fdc_id.lower() if isinstance(fdc_id, str) else str(fdc_id)
    
    for food in KENYA_FOODS:
        food_code = str(food.get('code', '')).lower()
        if food_code == fdc_id_lower:
            nutrients = food.get('nutrients', {})
            return jsonify({
                'food': {
                    'fdcId': food.get('code'),
                    'code': food.get('code'),
                    'name': food.get('name'),
                    'description': food.get('name'),
                    'category': food.get('category', 'Local Food'),
                    'calories': nutrients.get('Energy_kcal', 0),
                    'protein': nutrients.get('Protein_g', 0),
                    'carbs': nutrients.get('Carbohydrate_g', 0),
                    'fat': nutrients.get('Fat_g', 0),
                    'fiber': nutrients.get('Fiber_g', 0),
                    'nutrients': nutrients,
                    'source': 'kenya_local',
                    'is_verified': food.get('is_verified', True)
                }
            })
    
    # If not found in Kenya foods, try USDA
    api_key = getattr(Config, 'USDA_API_KEY', None) or os.getenv('USDA_API_KEY', '')
    
    if api_key and api_key != 'YOUR_KEY_HERE':
        try:
            url = f"{USDA_BASE_URL}/food/{fdc_id}"
            params = {"api_key": api_key}
            response = requests.get(url, params=params, timeout=10)
            
            if response.status_code == 200:
                food_data = response.json()
                nutrients = extract_nutrients(food_data)
                
                return jsonify({
                    'food': {
                        'fdcId': food_data.get('fdcId'),
                        'code': str(food_data.get('fdcId')),
                        'name': food_data.get('description', ''),
                        'description': food_data.get('description', ''),
                        'brandOwner': food_data.get('brandOwner', ''),
                        'category': food_data.get('foodCategory', ''),
                        'calories': nutrients['calories'],
                        'protein': nutrients['protein'],
                        'carbs': nutrients['carbs'],
                        'fat': nutrients['fat'],
                        'fiber': nutrients['fiber'],
                        'source': 'usda',
                        'is_verified': True
                    }
                })
        except Exception as e:
            current_app.logger.error(f"USDA food details error: {e}")
    
    return jsonify({'error': 'Food not found'}), 404


@food_bp.route('/kenya', methods=['GET'])
@jwt_required()
def get_all_kenya_foods():
    """Get all Kenya foods"""
    return jsonify({
        'foods': KENYA_FOODS,
        'total': len(KENYA_FOODS)
    })


@food_bp.route('/kenya/categories', methods=['GET'])
@jwt_required()
def get_kenya_categories():
    """Get all unique categories from Kenya foods"""
    categories = set()
    for food in KENYA_FOODS:
        category = food.get('category')
        if category:
            categories.add(category)
    
    return jsonify({
        'categories': sorted(list(categories)),
        'total': len(categories)
    })