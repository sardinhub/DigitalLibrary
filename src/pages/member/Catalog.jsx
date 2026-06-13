import React, { useState } from 'react';
import { Search, Filter } from 'lucide-react';
import BookCard from '../../components/ui/BookCard';
import './Catalog.css';

// Mock Data
const MOCK_BOOKS = [
  {
    id: 1,
    title: 'The Design of Everyday Things',
    author: 'Don Norman',
    type: 'Physical',
    rating: 4.8,
    available: 3,
    shelfLocation: 'A1-02',
    coverUrl: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&q=80&w=300'
  },
  {
    id: 2,
    title: 'Clean Code: A Handbook of Agile Software Craftsmanship',
    author: 'Robert C. Martin',
    type: 'E-book',
    rating: 4.9,
    available: 999, // Infinite for e-book
    coverUrl: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&q=80&w=300'
  },
  {
    id: 3,
    title: 'Refactoring UI',
    author: 'Adam Wathan & Steve Schoger',
    type: 'Physical',
    rating: 4.7,
    available: 0,
    shelfLocation: 'B3-15',
    coverUrl: 'https://images.unsplash.com/photo-1561677978-583a8c7a4b43?auto=format&fit=crop&q=80&w=300'
  },
  {
    id: 4,
    title: 'Thinking, Fast and Slow',
    author: 'Daniel Kahneman',
    type: 'E-book',
    rating: 4.6,
    available: 999,
    coverUrl: 'https://images.unsplash.com/photo-1589829085413-56de8ae18c73?auto=format&fit=crop&q=80&w=300'
  }
];

const Catalog = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('All');

  const filteredBooks = MOCK_BOOKS.filter(book => {
    const matchesSearch = book.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          book.author.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = filterType === 'All' || book.type === filterType;
    return matchesSearch && matchesType;
  });

  const handleAction = (book) => {
    if (book.type === 'Physical' && book.available > 0) {
      alert(`Booking buku: ${book.title}`);
    } else if (book.type === 'E-book') {
      alert(`Membaca e-book: ${book.title}`);
    } else {
      alert(`Buku sedang tidak tersedia`);
    }
  };

  return (
    <div className="container catalog-page animate-fade-in">
      <header className="catalog-header">
        <h1>Katalog Perpustakaan</h1>
        <p>Temukan ribuan koleksi buku fisik dan digital.</p>
      </header>

      <div className="catalog-controls glass">
        <div className="search-bar">
          <Search className="search-icon" size={20} />
          <input 
            type="text" 
            placeholder="Cari Judul, Penulis, atau ISBN..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        
        <div className="filter-controls">
          <Filter size={20} className="filter-icon" />
          <select 
            value={filterType} 
            onChange={(e) => setFilterType(e.target.value)}
            className="filter-select"
          >
            <option value="All">Semua Format</option>
            <option value="Physical">Buku Fisik</option>
            <option value="E-book">E-book</option>
          </select>
        </div>
      </div>

      <div className="book-grid">
        {filteredBooks.length > 0 ? (
          filteredBooks.map(book => (
            <BookCard key={book.id} book={book} onAction={handleAction} />
          ))
        ) : (
          <div className="no-results">
            <p>Tidak ada buku yang sesuai dengan pencarian Anda.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Catalog;
