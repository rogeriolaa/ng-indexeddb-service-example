import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { IndexedDBService, ItemData } from '../../services/indexeddb';

@Component({
  selector: 'app-posts',
  templateUrl: './posts.html',
  standalone: true
})
export class PostsComponent implements OnInit {
  posts: any[] = [];
  loading = true;
  error = '';

  constructor(
    private http: HttpClient,
    private indexedDBService: IndexedDBService
  ) {}

  ngOnInit(): void {
    // Busca os posts usando cache IndexedDB, TTL de 10 minutos
    this.indexedDBService.getData(
      'jsonplaceholder-posts',
      this.http.get('https://jsonplaceholder.typicode.com/posts'),
      10 * 60 * 1000
    ).subscribe({
      next: result => {
        this.posts = result?.value ?? [];
        this.loading = false;
      },
      error: err => {
        this.error = 'Failed to load posts!';
        this.loading = false;
      }
    });
  }
}
