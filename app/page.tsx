'use client';

import { useState, useEffect } from 'react';
import { DragDropContext, Droppable, Draggable, DropResult } from 'react-beautiful-dnd';
import { Search, ChevronLeft, ChevronRight, Download, Upload, X, Star } from 'lucide-react';

interface WatchlistItem {
  id: string;
  title: string;
  poster: string;
  type: 'movie' | 'tv';
  score?: number;
  notes?: string;
}

interface Categories {
  watching: WatchlistItem[];
  planning: WatchlistItem[];
  watched: WatchlistItem[];
  dropped: WatchlistItem[];
}

type CategoryKey = keyof Categories;
type FilterType = 'all' | 'movie' | 'tv';

const initialData: Categories = {
  watching: [
    { id: 'w1', title: 'Breaking Bad', poster: 'https://image.tmdb.org/t/p/w500/ggFHVNu6YYI5L9pCfOacjizRGt.jpg', type: 'tv', score: 10, notes: 'Best show ever' },
    { id: 'w2', title: 'The Matrix', poster: 'https://image.tmdb.org/t/p/w500/f89U3ADr1oiB1s9GkdPOEpXUk5H.jpg', type: 'movie', score: 9 },
    { id: 'w3', title: 'Stranger Things', poster: 'https://image.tmdb.org/t/p/w500/49WJfeN0moxb9IPfGn8AIqMGskD.jpg', type: 'tv', score: 8 },
  ],
  planning: [
    { id: 'p1', title: 'Inception', poster: 'https://image.tmdb.org/t/p/w500/9gk7adHYeDvHkCSEqAvQNLV5Uge.jpg', type: 'movie' },
    { id: 'p2', title: 'The Crown', poster: 'https://image.tmdb.org/t/p/w500/1M876KPjulVwppEpldhdc8V4o68.jpg', type: 'tv' },
    { id: 'p3', title: 'Dune', poster: 'https://image.tmdb.org/t/p/w500/d5NXSklXo0qyIYkgV94XAgMIckC.jpg', type: 'movie' },
    { id: 'p4', title: 'The Last of Us', poster: 'https://image.tmdb.org/t/p/w500/uKvVjHNqB5VmOrdxqAt2F7J78ED.jpg', type: 'tv' },
  ],
  watched: [
    { id: 'wa1', title: 'The Shawshank Redemption', poster: 'https://image.tmdb.org/t/p/w500/q6y0Go1tsGEsmtFryDOJo3dEmqu.jpg', type: 'movie', score: 10, notes: 'Masterpiece' },
    { id: 'wa2', title: 'Game of Thrones', poster: 'https://image.tmdb.org/t/p/w500/1XS1oqL89opfnbLl8WnZY1O1uJx.jpg', type: 'tv', score: 8 },
    { id: 'wa3', title: 'Interstellar', poster: 'https://image.tmdb.org/t/p/w500/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg', type: 'movie', score: 9 },
  ],
  dropped: [
    { id: 'd1', title: 'Lost', poster: 'https://image.tmdb.org/t/p/w500/og6S0aTZU6YUJAbqxeKjCa3kY1E.jpg', type: 'tv', score: 5, notes: 'Too confusing' },
  ],
};

export default function Home() {
  const [categories, setCategories] = useState<Categories>(initialData);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);
  const [editingItem, setEditingItem] = useState<{ item: WatchlistItem; category: CategoryKey } | null>(null);
  const [filters, setFilters] = useState<Record<CategoryKey, FilterType>>({
    watching: 'all',
    planning: 'all',
    watched: 'all',
    dropped: 'all',
  });
  const [manualAdd, setManualAdd] = useState(false);
  const [manualTitle, setManualTitle] = useState('');
  const [manualPoster, setManualPoster] = useState('');
  const [manualType, setManualType] = useState<'movie' | 'tv'>('movie');
  const [targetCategory, setTargetCategory] = useState<CategoryKey>('planning');

  useEffect(() => {
    const saved = localStorage.getItem('watchlist-data');
    if (saved) {
      setCategories(JSON.parse(saved));
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('watchlist-data', JSON.stringify(categories));
  }, [categories]);

  const searchContent = async (query: string) => {
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }

    setSearching(true);
    try {
      const [movieRes, tvRes] = await Promise.all([
        fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(query)}&media=movie&limit=5`),
        fetch(`https://api.tvmaze.com/search/shows?q=${encodeURIComponent(query)}`),
      ]);

      const movieData = await movieRes.json();
      const tvData = await tvRes.json();

      const movies = movieData.results?.slice(0, 3).map((item: any) => ({
        title: item.trackName,
        poster: item.artworkUrl100?.replace('100x100', '500x500') || '',
        type: 'movie' as const,
      })) || [];

      const shows = tvData?.slice(0, 3).map((item: any) => ({
        title: item.show.name,
        poster: item.show.image?.original || item.show.image?.medium || '',
        type: 'tv' as const,
      })) || [];

      setSearchResults([...movies, ...shows]);
    } catch (error) {
      console.error('Search error:', error);
    } finally {
      setSearching(false);
    }
  };

  useEffect(() => {
    const debounce = setTimeout(() => {
      searchContent(searchQuery);
    }, 500);
    return () => clearTimeout(debounce);
  }, [searchQuery]);

  const onDragEnd = (result: DropResult) => {
    const { source, destination } = result;

    if (!destination) return;
    if (source.droppableId === destination.droppableId && source.index === destination.index) return;

    const sourceCategory = source.droppableId as CategoryKey;
    const destCategory = destination.droppableId as CategoryKey;

    const newCategories = { ...categories };
    const sourceItems = Array.from(newCategories[sourceCategory]);
    const [movedItem] = sourceItems.splice(source.index, 1);

    if (sourceCategory === destCategory) {
      sourceItems.splice(destination.index, 0, movedItem);
      newCategories[sourceCategory] = sourceItems;
    } else {
      const destItems = Array.from(newCategories[destCategory]);
      destItems.splice(destination.index, 0, movedItem);
      newCategories[sourceCategory] = sourceItems;
      newCategories[destCategory] = destItems;
    }

    setCategories(newCategories);
  };

  const addItem = (item: { title: string; poster: string; type: 'movie' | 'tv' }, category: CategoryKey) => {
    const newItem: WatchlistItem = {
      id: Date.now().toString(),
      ...item,
    };
    setCategories({
      ...categories,
      [category]: [...categories[category], newItem],
    });
    setSearchQuery('');
    setSearchResults([]);
    setManualAdd(false);
    setManualTitle('');
    setManualPoster('');
  };

  const updateItem = (category: CategoryKey, itemId: string, updates: Partial<WatchlistItem>) => {
    setCategories({
      ...categories,
      [category]: categories[category].map(item =>
        item.id === itemId ? { ...item, ...updates } : item
      ),
    });
  };

  const deleteItem = (category: CategoryKey, itemId: string) => {
    setCategories({
      ...categories,
      [category]: categories[category].filter(item => item.id !== itemId),
    });
    setEditingItem(null);
  };

  const exportData = () => {
    const dataStr = JSON.stringify(categories, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'watchlist-backup.json';
    link.click();
  };

  const importData = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target?.result as string);
        setCategories(data);
      } catch (error) {
        alert('Invalid file format');
      }
    };
    reader.readAsText(file);
  };

  const filterItems = (items: WatchlistItem[], filter: FilterType) => {
    if (filter === 'all') return items;
    return items.filter(item => item.type === filter);
  };

  const categoryData = [
    { key: 'watching' as CategoryKey, title: 'Currently Watching', color: 'from-blue-500/20 to-purple-500/20' },
    { key: 'planning' as CategoryKey, title: 'Planning to Watch', color: 'from-green-500/20 to-teal-500/20' },
    { key: 'watched' as CategoryKey, title: 'Watched', color: 'from-yellow-500/20 to-orange-500/20' },
    { key: 'dropped' as CategoryKey, title: 'Dropped', color: 'from-red-500/20 to-pink-500/20' },
  ];

  return (
    <div className="h-screen flex overflow-hidden">
      {/* Sidebar */}
      <div className={`transition-all duration-300 ${sidebarOpen ? 'w-80' : 'w-0'} relative`}>
        <div className={`glass-panel h-full m-4 p-6 overflow-y-auto slide-in ${!sidebarOpen && 'opacity-0'}`}>
          <h1 className="text-2xl font-bold mb-6 bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
            Watchlist
          </h1>

          {/* Search */}
          <div className="mb-6">
            <div className="relative">
              <Search className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search movies & shows..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 glass-panel bg-white/5 border-white/10 text-white rounded-lg"
              />
            </div>
            {searching && <p className="text-xs text-gray-400 mt-2">Searching...</p>}
            {searchResults.length > 0 && (
              <div className="mt-2 space-y-2">
                {searchResults.map((result, idx) => (
                  <div
                    key={idx}
                    className="glass-panel p-3 cursor-pointer hover:bg-white/10 transition-all flex items-center gap-3"
                    onClick={() => {
                      setManualTitle(result.title);
                      setManualPoster(result.poster);
                      setManualType(result.type);
                      setManualAdd(true);
                    }}
                  >
                    {result.poster && (
                      <img src={result.poster} alt={result.title} className="w-12 h-16 object-cover rounded" />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{result.title}</p>
                      <p className="text-xs text-gray-400">{result.type === 'movie' ? 'Movie' : 'TV Show'}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Manual Add */}
          {manualAdd && (
            <div className="glass-panel p-4 mb-6 space-y-3">
              <div className="flex justify-between items-center">
                <h3 className="text-sm font-semibold">Add Item</h3>
                <button onClick={() => setManualAdd(false)} className="text-gray-400 hover:text-white">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <input
                type="text"
                placeholder="Title"
                value={manualTitle}
                onChange={(e) => setManualTitle(e.target.value)}
                className="w-full px-3 py-2 glass-panel bg-white/5 border-white/10 text-white rounded-lg text-sm"
              />
              <input
                type="text"
                placeholder="Poster URL"
                value={manualPoster}
                onChange={(e) => setManualPoster(e.target.value)}
                className="w-full px-3 py-2 glass-panel bg-white/5 border-white/10 text-white rounded-lg text-sm"
              />
              <div className="flex gap-2">
                <button
                  onClick={() => setManualType('movie')}
                  className={`flex-1 px-3 py-2 rounded-lg text-sm ${manualType === 'movie' ? 'bg-white/20' : 'bg-white/5'}`}
                >
                  Movie
                </button>
                <button
                  onClick={() => setManualType('tv')}
                  className={`flex-1 px-3 py-2 rounded-lg text-sm ${manualType === 'tv' ? 'bg-white/20' : 'bg-white/5'}`}
                >
                  TV
                </button>
              </div>
              <select
                value={targetCategory}
                onChange={(e) => setTargetCategory(e.target.value as CategoryKey)}
                className="w-full px-3 py-2 glass-panel bg-white/5 border-white/10 text-white rounded-lg text-sm"
              >
                <option value="watching">Currently Watching</option>
                <option value="planning">Planning to Watch</option>
                <option value="watched">Watched</option>
                <option value="dropped">Dropped</option>
              </select>
              <button
                onClick={() => {
                  if (manualTitle && manualPoster) {
                    addItem({ title: manualTitle, poster: manualPoster, type: manualType }, targetCategory);
                  }
                }}
                className="w-full px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-sm font-medium"
              >
                Add
              </button>
            </div>
          )}

          {!manualAdd && (
            <button
              onClick={() => setManualAdd(true)}
              className="w-full mb-6 px-4 py-2 glass-panel hover:bg-white/10 rounded-lg text-sm"
            >
              + Manual Add
            </button>
          )}

          {/* Import/Export */}
          <div className="flex gap-2 mb-4">
            <button
              onClick={exportData}
              className="flex-1 flex items-center justify-center gap-2 px-3 py-2 glass-panel hover:bg-white/10 rounded-lg text-sm"
            >
              <Download className="w-4 h-4" />
              Export
            </button>
            <label className="flex-1 flex items-center justify-center gap-2 px-3 py-2 glass-panel hover:bg-white/10 rounded-lg text-sm cursor-pointer">
              <Upload className="w-4 h-4" />
              Import
              <input type="file" accept=".json" onChange={importData} className="hidden" />
            </label>
          </div>
        </div>
      </div>

      {/* Toggle Button */}
      <button
        onClick={() => setSidebarOpen(!sidebarOpen)}
        className="absolute left-0 top-1/2 -translate-y-1/2 z-50 glass-panel p-2 ml-4 hover:bg-white/10 transition-all"
        style={{ left: sidebarOpen ? '312px' : '0px' }}
      >
        {sidebarOpen ? <ChevronLeft className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
      </button>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-8">
        <DragDropContext onDragEnd={onDragEnd}>
          <div className="grid grid-cols-2 gap-6 max-w-[1600px] mx-auto">
            {categoryData.map(({ key, title, color }) => (
              <div key={key} className="glass-panel p-6">
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-xl font-bold">{title}</h2>
                  <div className="flex gap-2">
                    {(['all', 'movie', 'tv'] as FilterType[]).map((filter) => (
                      <button
                        key={filter}
                        onClick={() => setFilters({ ...filters, [key]: filter })}
                        className={`px-3 py-1 rounded-lg text-xs transition-all ${
                          filters[key] === filter ? 'bg-white/20' : 'bg-white/5 hover:bg-white/10'
                        }`}
                      >
                        {filter === 'all' ? 'All' : filter === 'movie' ? 'Movies' : 'TV'}
                      </button>
                    ))}
                  </div>
                </div>

                <Droppable droppableId={key}>
                  {(provided, snapshot) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.droppableProps}
                      className={`grid grid-cols-4 gap-4 min-h-[200px] p-4 rounded-lg transition-all ${
                        snapshot.isDraggingOver ? `bg-gradient-to-br ${color}` : ''
                      }`}
                    >
                      {filterItems(categories[key], filters[key]).map((item, index) => (
                        <Draggable key={item.id} draggableId={item.id} index={index}>
                          {(provided, snapshot) => (
                            <div
                              ref={provided.innerRef}
                              {...provided.draggableProps}
                              {...provided.dragHandleProps}
                              className={`transition-all ${snapshot.isDragging ? 'opacity-50' : ''}`}
                            >
                              <div
                                className="glass-panel overflow-hidden cursor-pointer hover:scale-105 transition-all group"
                                onClick={() => setEditingItem({ item, category: key })}
                              >
                                <div className="aspect-[2/3] relative">
                                  <img
                                    src={item.poster}
                                    alt={item.title}
                                    className="w-full h-full object-cover"
                                    onError={(e) => {
                                      (e.target as HTMLImageElement).src = 'https://via.placeholder.com/300x450?text=No+Poster';
                                    }}
                                  />
                                  {item.score && (
                                    <div className="absolute top-2 right-2 bg-black/70 backdrop-blur-sm px-2 py-1 rounded-lg flex items-center gap-1">
                                      <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
                                      <span className="text-xs font-bold">{item.score}</span>
                                    </div>
                                  )}
                                </div>
                                <div className="p-3">
                                  <p className="text-sm font-medium truncate">{item.title}</p>
                                  <p className="text-xs text-gray-400">{item.type === 'movie' ? 'Movie' : 'TV Show'}</p>
                                </div>
                              </div>
                            </div>
                          )}
                        </Draggable>
                      ))}
                      {provided.placeholder}
                    </div>
                  )}
                </Droppable>
              </div>
            ))}
          </div>
        </DragDropContext>
      </div>

      {/* Edit Panel */}
      {editingItem && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 fade-in"
          onClick={() => setEditingItem(null)}
        >
          <div
            className="glass-panel-strong p-8 max-w-2xl w-full m-4 fade-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-start mb-6">
              <h2 className="text-2xl font-bold">{editingItem.item.title}</h2>
              <button onClick={() => setEditingItem(null)} className="text-gray-400 hover:text-white">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div>
                <img
                  src={editingItem.item.poster}
                  alt={editingItem.item.title}
                  className="w-full rounded-lg"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = 'https://via.placeholder.com/300x450?text=No+Poster';
                  }}
                />
                <input
                  type="text"
                  placeholder="Poster URL"
                  value={editingItem.item.poster}
                  onChange={(e) =>
                    updateItem(editingItem.category, editingItem.item.id, { poster: e.target.value })
                  }
                  className="w-full mt-3 px-3 py-2 glass-panel bg-white/5 border-white/10 text-white rounded-lg text-sm"
                />
              </div>

              <div className="space-y-4">
                <div>
                  <label className="text-sm text-gray-400 mb-2 block">Title</label>
                  <input
                    type="text"
                    value={editingItem.item.title}
                    onChange={(e) =>
                      updateItem(editingItem.category, editingItem.item.id, { title: e.target.value })
                    }
                    className="w-full px-3 py-2 glass-panel bg-white/5 border-white/10 text-white rounded-lg"
                  />
                </div>

                <div>
                  <label className="text-sm text-gray-400 mb-2 block">Score</label>
                  <div className="grid grid-cols-5 gap-2">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((score) => (
                      <button
                        key={score}
                        onClick={() => updateItem(editingItem.category, editingItem.item.id, { score })}
                        className={`px-3 py-2 rounded-lg transition-all ${
                          editingItem.item.score === score
                            ? 'bg-yellow-500/30 border-2 border-yellow-400'
                            : 'glass-panel hover:bg-white/10'
                        }`}
                      >
                        {score}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-sm text-gray-400 mb-2 block">Notes</label>
                  <textarea
                    value={editingItem.item.notes || ''}
                    onChange={(e) =>
                      updateItem(editingItem.category, editingItem.item.id, { notes: e.target.value })
                    }
                    placeholder="Add your notes..."
                    className="w-full px-3 py-2 glass-panel bg-white/5 border-white/10 text-white rounded-lg h-32 resize-none"
                  />
                </div>

                <button
                  onClick={() => deleteItem(editingItem.category, editingItem.item.id)}
                  className="w-full px-4 py-2 bg-red-500/20 hover:bg-red-500/30 border border-red-500/50 rounded-lg text-sm font-medium"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
