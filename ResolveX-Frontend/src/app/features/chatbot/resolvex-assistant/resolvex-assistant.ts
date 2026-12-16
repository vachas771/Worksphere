import { Component, ElementRef, Injector, OnInit, afterNextRender, computed, effect, inject, viewChild } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { SUGGESTED_QUESTIONS } from '../../../mock-data/mock-assistant-topics';
import { MAX_MESSAGE_LENGTH } from '../../../models/assistant.model';
import { AssistantService } from '../../../services/assistant.service';
import { ChatBubble } from '../../../shared/components/chat-bubble/chat-bubble';
import { ConfirmButton } from '../../../shared/components/confirm-button/confirm-button';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { notBlank } from '../../../shared/validators/auth.validators';

@Component({
  selector: 'app-resolvex-assistant',
  imports: [ReactiveFormsModule, PageHeader, ChatBubble, ConfirmButton],
  templateUrl: './resolvex-assistant.html',
  styleUrl: './resolvex-assistant.scss',
})
export class ResolvexAssistant implements OnInit {
  private readonly assistant = inject(AssistantService);
  private readonly auth = inject(AuthService);
  private readonly injector = inject(Injector);

  readonly messages = this.assistant.messages;
  readonly thinking = this.assistant.thinking;
  readonly starters = SUGGESTED_QUESTIONS;
  readonly maxLength = MAX_MESSAGE_LENGTH;

  readonly form = new FormGroup({
    message: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, notBlank, Validators.maxLength(MAX_MESSAGE_LENGTH)],
    }),
  });

  private readonly scroller = viewChild<ElementRef<HTMLElement>>('scroller');
  private readonly field = viewChild<ElementRef<HTMLTextAreaElement>>('field');

  // SELECTORS: values derived from the store.
  readonly isEmpty = computed(() => this.messages().length === 0);
  readonly lastReply = computed(() => {
    const list = this.messages();
    for (let i = list.length - 1; i >= 0; i--) {
      if (list[i].role === 'assistant') return list[i];
    }
    return null;
  });

  constructor() {
    // Whenever the conversation or the typing state changes, scroll to the newest line.
    // The new content only exists AFTER Angular renders, hence afterNextRender.
    // Assigning scrollTop jumps instantly, so there is no scrolling animation to disable.
    effect(() => {
      this.messages();
      this.thinking();
      afterNextRender(
        () => {
          const box = this.scroller()?.nativeElement;
          if (box) box.scrollTop = box.scrollHeight;
        },
        { injector: this.injector },
      );
    });
  }

  // Lifecycle hook: runs once, before the first render. Binds the chat to this user.
  ngOnInit(): void {
    const user = this.auth.currentUser();
    if (user) this.assistant.openFor(user.id);
  }

  get invalid(): boolean {
    const control = this.form.controls.message;
    return control.invalid && (control.touched || control.dirty);
  }

  // Enter sends. Shift + Enter inserts a new line. While an input method (IME) is
  // composing characters, Enter confirms the composition, so we must not send.
  onEnter(event: Event): void {
    const key = event as KeyboardEvent;
    if (key.shiftKey || key.isComposing) return;
    event.preventDefault(); // otherwise the textarea would add a line break
    this.submit();
  }

  submit(): void {
    const control = this.form.controls.message;
    if (control.invalid) {
      control.markAsTouched(); // reveals the message
      return;
    }
    if (this.thinking()) return;

    this.assistant.send(control.value);
    this.form.reset();
    this.focusField();
  }

  // A suggestion chip: send it directly.
  ask(question: string): void {
    if (this.thinking()) return;
    this.assistant.send(question);
    this.focusField(); // the chip that was clicked is about to disappear, so keep focus somewhere useful
  }

  stop(): void {
    this.assistant.stop();
    this.focusField();
  }

  clear(): void {
    this.assistant.clear();
    this.focusField();
  }

  private focusField(): void {
    this.field()?.nativeElement.focus();
  }
}