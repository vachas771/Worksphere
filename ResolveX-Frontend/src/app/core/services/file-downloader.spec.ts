import { TestBed } from '@angular/core/testing';
import { FileDownloader } from './file-downloader';

describe('FileDownloader', () => {
  it('saves text as a file through a temporary link, then cleans up', () => {
    // Stub the click so the test browser never really downloads or navigates.
    const click = spyOn(HTMLAnchorElement.prototype, 'click');
    const create = spyOn(URL, 'createObjectURL').and.returnValue('blob:test');
    const revoke = spyOn(URL, 'revokeObjectURL');

    TestBed.inject(FileDownloader).save('report.csv', 'a,b', 'text/csv');

    const blob = create.calls.mostRecent().args[0] as Blob;
    expect(blob.type).toBe('text/csv;charset=utf-8');
    expect(blob.size).toBe(3);
    expect(click).toHaveBeenCalledTimes(1);
    expect(revoke).toHaveBeenCalledWith('blob:test');
    expect(document.querySelector('a[download="report.csv"]')).toBeNull(); // the link is removed again
  });
});