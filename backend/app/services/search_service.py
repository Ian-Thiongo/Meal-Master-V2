"""
Meilisearch Search Service
"""
import os
import json

try:
    import meilisearch
    MEILISEARCH_AVAILABLE = True
except ImportError:
    MEILISEARCH_AVAILABLE = False


class SearchService:
    def __init__(self):
        self._client = None
    
    @property
    def client(self):
        if not MEILISEARCH_AVAILABLE:
            return None
        if self._client is None:
            url = os.getenv('MEILISEARCH_URL', 'http://localhost:7700')
            key = os.getenv('MEILISEARCH_MASTER_KEY', 'masterKey123')
            self._client = meilisearch.Client(url, key)
        return self._client
    
    def get_foods_index(self):
        if not self.client:
            return None
        return self.client.index('foods')
    
    def search_foods(self, query, filters=None, limit=20, offset=0):
        index = self.get_foods_index()
        if not index:
            return {'hits': [], 'total': 0, 'query': query}
        
        search_params = {
            'limit': min(limit, 100),
            'offset': offset,
        }
        
        if filters:
            filter_parts = []
            if filters.get('is_kenyan'):
                filter_parts.append("is_kenyan = true")
            if filters.get('is_vegetarian'):
                filter_parts.append("is_vegetarian = true")
            if filter_parts:
                search_params['filter'] = ' AND '.join(filter_parts)
        
        result = index.search(query, search_params)
        return {
            'query': query,
            'hits': result['hits'],
            'total': result.get('estimatedTotalHits', 0),
            'processing_time_ms': result.get('processingTimeMs', 0)
        }
    
    def index_foods(self, foods, batch_size=1000):
        index = self.get_foods_index()
        if not index:
            return {'error': 'Meilisearch not available'}
        
        for i in range(0, len(foods), batch_size):
            batch = foods[i:i + batch_size]
            index.add_documents(batch)
        
        return {'indexed': len(foods)}
    
    def get_index_stats(self):
        index = self.get_foods_index()
        if not index:
            return {'total_documents': 0, 'error': 'Meilisearch not available'}
        stats = index.get_stats()
        return {'total_documents': stats['numberOfDocuments']}


search_service = SearchService()
