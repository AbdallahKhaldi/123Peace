import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { XMarkIcon, MagnifyingGlassIcon, UserGroupIcon, CalendarIcon } from '@heroicons/react/24/outline';
import { searchAPI } from '../utils/api';
import { toast } from 'react-toastify';

const SearchModal = ({ isOpen, onClose }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState({ alumni: [], events: [], totalResults: 0 });
  const [loading, setLoading] = useState(false);
  const [searchType, setSearchType] = useState('all');
  const inputRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  useEffect(() => {
    if (query.length >= 2) {
      const timeoutId = setTimeout(() => {
        performSearch();
      }, 300);
      return () => clearTimeout(timeoutId);
    } else {
      setResults({ alumni: [], events: [], totalResults: 0 });
    }
  }, [query, searchType]);

  const performSearch = async () => {
    setLoading(true);
    try {
      const response = await searchAPI.search({ q: query, type: searchType });
      setResults(response.data.results);
    } catch (error) {
      toast.error('Search failed');
    } finally {
      setLoading(false);
    }
  };

  const handleResultClick = (type, id) => {
    if (type === 'alumni') {
      navigate(`/alumni/${id}`);
    } else if (type === 'event') {
      navigate(`/events/${id}`);
    }
    onClose();
    setQuery('');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex min-h-screen items-start justify-center p-4 pt-16">
        {/* Backdrop */}
        <div
          className="fixed inset-0 bg-gray-900 bg-opacity-50 transition-opacity"
          onClick={onClose}
        />

        {/* Modal */}
        <div className="relative w-full max-w-2xl transform overflow-hidden rounded-xl bg-white shadow-2xl transition-all">
          {/* Search input */}
          <div className="border-b border-gray-200 p-4">
            <div className="flex items-center space-x-3">
              <MagnifyingGlassIcon className="w-6 h-6 text-gray-400" />
              <input
                ref={inputRef}
                type="text"
                className="flex-1 bg-transparent text-lg outline-none"
                placeholder="Search alumni or events..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleKeyDown}
              />
              {loading && <div className="spinner border-primary-600"></div>}
              <button
                onClick={onClose}
                className="text-gray-400 hover:text-gray-600"
              >
                <XMarkIcon className="w-6 h-6" />
              </button>
            </div>

            {/* Search type filter */}
            <div className="flex space-x-2 mt-4">
              {['all', 'alumni', 'events'].map((type) => (
                <button
                  key={type}
                  onClick={() => setSearchType(type)}
                  className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
                    searchType === type
                      ? 'bg-primary-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {type.charAt(0).toUpperCase() + type.slice(1)}
                </button>
              ))}
            </div>
          </div>

          {/* Results */}
          <div className="max-h-96 overflow-y-auto">
            {query.length < 2 ? (
              <div className="p-8 text-center text-gray-500">
                Type at least 2 characters to search
              </div>
            ) : results.totalResults === 0 && !loading ? (
              <div className="p-8 text-center text-gray-500">
                No results found for "{query}"
              </div>
            ) : (
              <div className="divide-y divide-gray-200">
                {/* Alumni results */}
                {results.alumni.length > 0 && (
                  <div className="p-4">
                    <h3 className="text-sm font-semibold text-gray-500 mb-3 flex items-center">
                      <UserGroupIcon className="w-4 h-4 mr-2" />
                      Alumni ({results.alumni.length})
                    </h3>
                    <div className="space-y-2">
                      {results.alumni.map((alumni) => (
                        <button
                          key={alumni.id}
                          onClick={() => handleResultClick('alumni', alumni.id)}
                          className="w-full text-left p-3 rounded-lg hover:bg-gray-50 transition-colors"
                        >
                          <div className="font-medium text-gray-900">{alumni.fullName}</div>
                          <div className="text-sm text-gray-600">{alumni.email}</div>
                          {alumni.currentJob && (
                            <div className="text-sm text-gray-500">{alumni.currentJob}</div>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Event results */}
                {results.events.length > 0 && (
                  <div className="p-4">
                    <h3 className="text-sm font-semibold text-gray-500 mb-3 flex items-center">
                      <CalendarIcon className="w-4 h-4 mr-2" />
                      Events ({results.events.length})
                    </h3>
                    <div className="space-y-2">
                      {results.events.map((event) => (
                        <button
                          key={event.id}
                          onClick={() => handleResultClick('event', event.id)}
                          className="w-full text-left p-3 rounded-lg hover:bg-gray-50 transition-colors"
                        >
                          <div className="font-medium text-gray-900">{event.name}</div>
                          <div className="text-sm text-gray-600">
                            {new Date(event.startDate).toLocaleDateString()}
                            {event.location && ` • ${event.location}`}
                          </div>
                          <div className="text-sm text-gray-500">
                            {event._count.participants} participants
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="border-t border-gray-200 bg-gray-50 px-4 py-3 text-xs text-gray-500">
            Press <kbd className="px-2 py-1 bg-white border border-gray-300 rounded">Esc</kbd> to
            close
          </div>
        </div>
      </div>
    </div>
  );
};

export default SearchModal;
