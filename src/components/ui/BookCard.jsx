import React from 'react';
import { Star, MapPin } from 'lucide-react';
import Button from './Button';
import './BookCard.css';

const BookCard = ({ book, onAction }) => {
  return (
    <div className="card book-card animate-fade-in">
      <div className="book-cover">
        {book.coverUrl ? (
          <img src={book.coverUrl} alt={book.title} />
        ) : (
          <div className="book-cover-placeholder">
            <span>{book.title[0]}</span>
          </div>
        )}
        <div className={`book-type-badge ${book.type === 'E-book' ? 'ebook' : 'physical'}`}>
          {book.type}
        </div>
      </div>
      
      <div className="book-info">
        <h3 className="book-title">{book.title}</h3>
        <p className="book-author">{book.author}</p>
        
        <div className="book-meta">
          <div className="book-rating">
            <Star size={14} className="star-icon" fill="currentColor" />
            <span>{book.rating}</span>
          </div>
          {book.type === 'Physical' && book.shelfLocation && (
            <div className="book-location">
              <MapPin size={14} />
              <span>{book.shelfLocation}</span>
            </div>
          )}
        </div>
        
        <div className="book-footer">
          <div className="book-stock">
            <span className={`status-indicator ${book.available > 0 ? 'available' : 'unavailable'}`}></span>
            {book.available} Tersedia
          </div>
          <Button variant="accent" onClick={() => onAction(book)}>
            {book.type === 'Physical' ? 'Booking' : 'Baca Sekarang'}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default BookCard;
