import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { PostsComponent } from './components/posts/posts';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, PostsComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  protected readonly title = signal('indexeddb-service-example');
}
