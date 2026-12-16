import { AssistantReply, AssistantTopic, ChatAction } from '../models/assistant.model';

const Q_VPN = 'How can I connect to the company VPN?';
const Q_OUTLOOK = 'How do I reset my Outlook password?';
const Q_SOFTWARE = 'How can I request software installation?';
const Q_SLOW = 'My laptop is running slowly. What should I do?';
const Q_PRINTER = 'My printer is not working';
const Q_WIFI = 'The Wi-Fi keeps disconnecting';
const Q_TICKET = 'How do I raise a ticket?';
const Q_ID = 'How do I get a new ID card?';
const Q_ACCESS = 'How do I get access to a shared folder?';

// The four example questions from the project brief.
export const SUGGESTED_QUESTIONS: string[] = [Q_VPN, Q_OUTLOOK, Q_SOFTWARE, Q_SLOW];

const CREATE_TICKET: ChatAction = { label: 'Create a ticket', route: '/employee/create-ticket' };

// ORDER MATTERS: when two topics score the same, the earlier one wins.
// Greetings come last so "Hi, I need help with VPN" is answered about the VPN.
export const ASSISTANT_TOPICS: AssistantTopic[] = [
  {
    id: 'vpn',
    keywords: ['vpn', 'connect', 'gateway', 'timeout'],
    reply: {
      text:
        'To connect to the company VPN:\n' +
        '1. Open the VPN client from the Start menu or the system tray.\n' +
        '2. Choose the company gateway and sign in with your work email.\n' +
        '3. Approve the sign-in prompt on your phone.\n' +
        'If you see a timeout error, check your internet connection first, then restart the VPN client.',
      suggestions: [Q_WIFI, Q_OUTLOOK],
      action: CREATE_TICKET,
    },
  },
  {
    id: 'outlook-password',
    keywords: ['outlook', 'email', 'mail', 'password', 'reset', 'login', 'locked'],
    reply: {
      text:
        'To reset your Outlook or email password:\n' +
        '1. Press Ctrl + Alt + Delete and choose "Change a password".\n' +
        '2. Pick a new password: at least 8 characters, with upper and lower case letters, a number and a symbol.\n' +
        '3. Restart Outlook and sign in with the new password.\n' +
        'If your account is locked, raise a ticket and IT Support will unlock it.',
      suggestions: [Q_VPN, Q_TICKET],
      action: CREATE_TICKET,
    },
  },
  {
    id: 'software',
    keywords: ['software', 'install', 'application', 'app', 'licence', 'license', 'download'],
    reply: {
      text:
        'To request new software:\n' +
        '1. Open Create Ticket and choose Information Technology, then Software Installation.\n' +
        '2. Name the software and version, and explain why you need it.\n' +
        '3. A paid licence may need your manager\'s approval. IT Support will confirm the schedule on your ticket.',
      suggestions: [Q_ACCESS, Q_TICKET],
      action: CREATE_TICKET,
    },
  },
  {
    id: 'slow-laptop',
    keywords: ['slow', 'laptop', 'freez', 'hang', 'performance', 'computer', 'memory', 'disk'],
    reply: {
      text:
        'If your laptop is running slowly, try this:\n' +
        '1. Save your work and restart. A full restart clears more than closing the lid.\n' +
        '2. Close programs and browser tabs you are not using.\n' +
        '3. Check free disk space. Below about 10% free, Windows slows down.\n' +
        '4. Install any pending updates.\n' +
        'If it is still slow, raise a ticket and include your laptop asset tag.',
      suggestions: [Q_PRINTER, Q_TICKET],
      action: CREATE_TICKET,
    },
  },
  {
    id: 'network',
    keywords: ['wifi', 'network', 'internet', 'ethernet', 'connect'],
    reply: {
      text:
        'For Wi-Fi and network problems:\n' +
        '1. Turn Wi-Fi off and on again, or reconnect to the office network.\n' +
        '2. Try a cable if there is a network port at your desk.\n' +
        '3. Check whether colleagues near you have the same problem.\n' +
        'If it keeps dropping, raise a ticket and tell us the floor and the time it happens.',
      suggestions: [Q_VPN, Q_TICKET],
      action: CREATE_TICKET,
    },
  },
  {
    id: 'printer',
    keywords: ['print', 'scan', 'toner', 'paper'],
    reply: {
      text:
        'If your printer is not working:\n' +
        '1. Check the printer shows no paper jam or low toner message.\n' +
        '2. Cancel stuck jobs in the print queue and print again.\n' +
        '3. Make sure you picked the printer on your own floor.\n' +
        'Still stuck? Raise a ticket with the printer name from the label on its front.',
      suggestions: [Q_WIFI, Q_TICKET],
      action: CREATE_TICKET,
    },
  },
  {
    id: 'id-card',
    keywords: ['id', 'card', 'badge', 'lanyard'],
    reply: {
      text:
        'For a new or replacement employee ID card:\n' +
        '1. Open Create Ticket and choose Human Resources, then Employee ID Card.\n' +
        '2. Attach a passport-size photo if you have one.\n' +
        'HR approves ID card requests, so you will see an approval status on your ticket.',
      suggestions: [Q_TICKET, Q_ACCESS],
      action: CREATE_TICKET,
    },
  },
  {
    id: 'access',
    keywords: ['access', 'permission', 'folder', 'drive', 'shared'],
    reply: {
      text:
        'To request access to a system or folder:\n' +
        '1. Open Create Ticket and choose Information Technology, then Access and Permissions.\n' +
        '2. Name the exact folder or system, and say who approved the access.\n' +
        'IT Support will confirm once it is set up.',
      suggestions: [Q_OUTLOOK, Q_TICKET],
      action: CREATE_TICKET,
    },
  },
  {
    id: 'workplace',
    keywords: ['ac', 'aircon', 'conditioning', 'chair', 'desk', 'furniture', 'maintenance', 'electricity', 'socket', 'leak', 'repair'],
    reply: {
      text:
        'For office and workplace issues (AC, lights, furniture, repairs):\n' +
        '1. Open Create Ticket and choose Administration.\n' +
        '2. Pick the closest category: Office Maintenance, Furniture, or Electricity and AC.\n' +
        '3. Give the floor, room or desk number so the team can find it.\n' +
        'Furniture requests need approval, so you will see an approval status on your ticket.',
      suggestions: [Q_ID, Q_TICKET],
      action: CREATE_TICKET,
    },
  },
  {
    id: 'ticket',
    keywords: ['ticket', 'raise'],
    reply: {
      text:
        'To raise a ticket:\n' +
        '1. Choose Create Ticket in the menu.\n' +
        '2. Pick the department and category, set a priority and describe the problem.\n' +
        '3. Attach a screenshot if it helps, then submit.\n' +
        'You can follow progress under My Tickets.',
      suggestions: [Q_SLOW, Q_VPN],
      action: CREATE_TICKET,
    },
  },
  {
    id: 'greeting',
    keywords: ['hello', 'hi', 'hey', 'morning', 'afternoon', 'evening'],
    reply: {
      text: 'Hello! I can help with VPN, email, software, printers, Wi-Fi, access and workplace requests. What do you need?',
      suggestions: SUGGESTED_QUESTIONS,
    },
  },
  {
    id: 'thanks',
    keywords: ['thank', 'cheers'],
    reply: { text: 'You are welcome! If anything else comes up, just ask.' },
  },
];

export const FALLBACK_REPLY: AssistantReply = {
  text:
    'I am not sure about that yet. Try asking about VPN, email, software, printers, Wi-Fi, access or ID cards. ' +
    'Or raise a ticket and the right team will help you.',
  suggestions: SUGGESTED_QUESTIONS,
  action: CREATE_TICKET,
};