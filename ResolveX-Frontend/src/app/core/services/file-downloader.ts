import { Injectable } from '@angular/core';

// A tiny service around a browser trick. Because it is a SERVICE, a page can ask for
// a download and a test can replace it with a spy (no real download happens).
@Injectable({ providedIn: 'root' })
export class FileDownloader {
  save(filename: string, content: string, mime = 'text/plain'): void {
    const url = URL.createObjectURL(new Blob([content], { type: `${mime};charset=utf-8` }));
    const link = document.createElement('a');
    link.href = url;
    link.download = filename; // tells the browser to save instead of navigate
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url); // free the memory
  }
}