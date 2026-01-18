"""
Meal Plan Generator Service for Meal Master

Generates personalized daily meal plans based on:
- User's TDEE (Total Daily Energy Expenditure)
- Dietary preferences (vegetarian, vegan)
- Local Kenya foods database
"""

import json
import random
import os
from typing import List, Dict, Optional, Tuple

# Food category keywords for meal classification
BREAKFAST_KEYWORDS = [
    'breakfast', 'porridge', 'bread', 'egg', 'toast', 'cereal',
    'milk', 'mandazi', 'chapati', 'pancake', 'omelette', 'mayai',
    'tea', 'coffee', 'uji', 'scrambled'
]

LUNCH_KEYWORDS = [
    'salad', 'sandwich', 'soup', 'stew', 'beans', 'lentils',
    'githeri', 'sukuma', 'cabbage', 'vegetable', 'curry'
]

DINNER_KEYWORDS = [
    'ugali', 'rice', 'beef', 'chicken', 'fish', 'stew', 'pilau',
    'nyama', 'samosa', 'pork', 'goat', 'lamb', 'tilapia', 'omena',
    'mukimo', 'matoke', 'chapati', 'naan'
]

SNACK_KEYWORDS = [
    'fruit', 'nuts', 'banana', 'mango', 'apple', 'biscuit',
    'cookie', 'juice', 'yogurt', 'avocado', 'groundnut',
    'cashew', 'passion', 'orange', 'pineapple', 'cake', 'scone'
]

# Foods to exclude for vegetarians
MEAT_KEYWORDS = [
    'beef', 'chicken', 'fish', 'pork', 'goat', 'lamb', 'meat',
    'nyama', 'tilapia', 'omena', 'liver', 'bacon', 'sausage'
]

# Foods to exclude for vegans (includes animal products)
ANIMAL_KEYWORDS = MEAT_KEYWORDS + [
    'egg', 'milk', 'cheese', 'cream', 'butter', 'ghee',
    'yogurt', 'mayai', 'honey'
]

# Ingredients/condiments that shouldn't be main meals
EXCLUDE_AS_MAIN_MEAL = [
    'margarine', 'oil', 'spice', 'powder', 'sauce', 'paste',
    'seasoning', 'condiment', 'salt', 'sugar', 'syrup',
    'garam masala', 'curry powder', 'turmeric', 'cumin',
    'coriander seed', 'fenugreek', 'parsley', 'ghee',
    'palm oil', 'fish liver', 'animal f', 'curry leaves',
    'tomato, paste', 'onion, spring'
]


class MealGenerator:
    """Service to generate personalized meal plans from Kenya foods database"""

    def __init__(self):
        self.foods = []
        self.foods_by_category = {
            'breakfast': [],
            'lunch': [],
            'dinner': [],
            'snack': [],
            'general': []
        }
        self._load_foods()

    def _load_foods(self):
        """Load and categorize foods from JSON file"""
        data_path = os.path.join(
            os.path.dirname(os.path.dirname(os.path.dirname(__file__))),
            'data', 'kenya_foods_clean.json'
        )

        try:
            with open(data_path, 'r', encoding='utf-8') as f:
                all_foods = json.load(f)
        except FileNotFoundError:
            print(f"Warning: Kenya foods file not found at {data_path}")
            return
        except json.JSONDecodeError:
            print("Warning: Invalid JSON in Kenya foods file")
            return

        # Filter and categorize foods
        for food in all_foods:
            nutrients = food.get('nutrients', {})
            calories = nutrients.get('Energy_kcal', 0)

            # Only include foods with reasonable calorie values (50-700 per serving)
            # This filters out data entry errors
            if not (50 <= calories <= 700):
                continue

            food_name = food.get('name', 'Unknown')
            name_lower = food_name.lower()

            # Skip ingredients/condiments that shouldn't be main meals
            if any(excl in name_lower for excl in EXCLUDE_AS_MAIN_MEAL):
                continue

            # Create normalized food entry
            food_entry = {
                'code': food.get('code', ''),
                'name': food_name,
                'calories': calories,
                'protein': nutrients.get('Protein_g', 0),
                'carbs': nutrients.get('Carbohydrate_g', 0),
                'fat': nutrients.get('Fat_g', 0),
                'fiber': nutrients.get('Fiber_g', 0)
            }

            self.foods.append(food_entry)

            # Categorize by meal type based on name keywords
            name_lower = food_entry['name'].lower()
            categorized = False

            if any(kw in name_lower for kw in BREAKFAST_KEYWORDS):
                self.foods_by_category['breakfast'].append(food_entry)
                categorized = True

            if any(kw in name_lower for kw in LUNCH_KEYWORDS):
                self.foods_by_category['lunch'].append(food_entry)
                categorized = True

            if any(kw in name_lower for kw in DINNER_KEYWORDS):
                self.foods_by_category['dinner'].append(food_entry)
                categorized = True

            if any(kw in name_lower for kw in SNACK_KEYWORDS):
                self.foods_by_category['snack'].append(food_entry)
                categorized = True

            # Add to general category if not specifically categorized
            if not categorized:
                self.foods_by_category['general'].append(food_entry)

        print(f"Loaded {len(self.foods)} foods with valid calorie data")
        for cat, items in self.foods_by_category.items():
            print(f"  - {cat}: {len(items)} items")

    def _filter_by_diet(self, foods: List[Dict], is_vegetarian: bool, is_vegan: bool) -> List[Dict]:
        """Filter foods based on dietary preferences"""
        if is_vegan:
            return [f for f in foods if not any(kw in f['name'].lower() for kw in ANIMAL_KEYWORDS)]
        elif is_vegetarian:
            return [f for f in foods if not any(kw in f['name'].lower() for kw in MEAT_KEYWORDS)]
        return foods

    def _select_food(
        self,
        category: str,
        target_calories: int,
        is_vegetarian: bool,
        is_vegan: bool,
        exclude_names: List[str] = None
    ) -> Optional[Dict]:
        """Select a food from a category that fits the calorie target"""
        exclude_names = exclude_names or []

        # Get foods from category, falling back to general if empty
        pool = self.foods_by_category.get(category, [])
        if not pool:
            pool = self.foods_by_category.get('general', [])

        # Also include some general foods for variety
        if category in ['lunch', 'dinner']:
            pool = pool + self.foods_by_category.get('general', [])

        # Filter by dietary preferences
        pool = self._filter_by_diet(pool, is_vegetarian, is_vegan)

        # Remove already selected foods
        pool = [f for f in pool if f['name'] not in exclude_names]

        if not pool:
            return None

        # Sort by how close they are to target calories
        pool_sorted = sorted(pool, key=lambda f: abs(f['calories'] - target_calories))

        # Pick from top candidates with some randomness
        top_candidates = pool_sorted[:min(5, len(pool_sorted))]
        return random.choice(top_candidates)

    def generate_daily_plan(
        self,
        tdee: float,
        is_vegetarian: bool = False,
        is_vegan: bool = False
    ) -> Tuple[List[Dict], Dict]:
        """
        Generate a daily meal plan targeting the user's TDEE.

        Args:
            tdee: Target daily calorie intake
            is_vegetarian: Exclude meat products
            is_vegan: Exclude all animal products

        Returns:
            Tuple of (list of meals, plan summary)
        """
        # Calorie distribution (approximate percentages)
        # Breakfast: 25%, Lunch: 30%, Dinner: 35%, Snack: 10%
        calorie_targets = {
            'breakfast': int(tdee * 0.25),
            'lunch': int(tdee * 0.30),
            'dinner': int(tdee * 0.35),
            'snack': int(tdee * 0.10)
        }

        meals = []
        selected_names = []
        total_calories = 0
        total_protein = 0
        total_carbs = 0
        total_fat = 0

        # Generate each meal
        for meal_type in ['breakfast', 'lunch', 'dinner', 'snack']:
            target = calorie_targets[meal_type]

            # Select a food for this meal
            food = self._select_food(
                category=meal_type,
                target_calories=target,
                is_vegetarian=is_vegetarian,
                is_vegan=is_vegan,
                exclude_names=selected_names
            )

            if food:
                # Calculate servings to match target calories
                servings = round(target / food['calories'], 1) if food['calories'] > 0 else 1
                servings = max(0.5, min(servings, 3.0))  # Limit servings between 0.5 and 3

                actual_calories = food['calories'] * servings
                actual_protein = (food.get('protein', 0) or 0) * servings
                actual_carbs = (food.get('carbs', 0) or 0) * servings
                actual_fat = (food.get('fat', 0) or 0) * servings

                meal = {
                    'meal_type': meal_type,
                    'food_name': food['name'],
                    'food_code': food.get('code', ''),
                    'servings': servings,
                    'calories': round(actual_calories, 1),
                    'protein': round(actual_protein, 2),
                    'carbs': round(actual_carbs, 2),
                    'fat': round(actual_fat, 2)
                }

                meals.append(meal)
                selected_names.append(food['name'])

                total_calories += actual_calories
                total_protein += actual_protein
                total_carbs += actual_carbs
                total_fat += actual_fat

        # Plan summary
        summary = {
            'target_tdee': tdee,
            'total_calories': round(total_calories, 1),
            'calorie_difference': round(total_calories - tdee, 1),
            'within_target': abs(total_calories - tdee) <= 200,
            'total_protein': round(total_protein, 1),
            'total_carbs': round(total_carbs, 1),
            'total_fat': round(total_fat, 1),
            'meal_count': len(meals),
            'is_vegetarian': is_vegetarian,
            'is_vegan': is_vegan
        }

        return meals, summary


# Global instance for reuse
_generator = None

def get_generator() -> MealGenerator:
    """Get or create the meal generator instance"""
    global _generator
    if _generator is None:
        _generator = MealGenerator()
    return _generator


def generate_daily_plan(
    tdee: float,
    is_vegetarian: bool = False,
    is_vegan: bool = False
) -> Tuple[List[Dict], Dict]:
    """
    Convenience function to generate a daily meal plan.

    Args:
        tdee: Target daily calorie intake
        is_vegetarian: Exclude meat products
        is_vegan: Exclude all animal products

    Returns:
        Tuple of (list of meals, plan summary)
    """
    generator = get_generator()
    return generator.generate_daily_plan(tdee, is_vegetarian, is_vegan)
