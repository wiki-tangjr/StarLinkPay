import React from 'react';
import { MessageSquare, ExternalLink } from 'lucide-react';

/**
 * Shows a modal with customer service contacts
 * @param {Function} showAlert - The showAlert function from useUI
 * @param {Object} contactConfig - The contact configuration object
 */
export const showContactModal = (showAlert, contactConfig) => {
    const contacts = contactConfig?.contacts || [];
    
    // Fallback for legacy config or empty contacts
    if (!contacts || contacts.length === 0) {
        if (contactConfig?.telegram) {
            window.open(contactConfig.telegram, '_blank');
        }
        return;
    }

    // If there is only one contact, we still show the modal for consistency, 
    // or we could open it directly. 
    // Given the requirement "manage multiple contacts", users might expect a selection if they added multiple.
    // If they only added one, a modal is still a safe UI.

    showAlert(
        <div className="flex flex-col gap-3 mt-2 w-full">
            {contacts.map((contact, index) => (
                <a 
                    key={contact.id || index} 
                    href={contact.link} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="flex items-center justify-between p-4 rounded-xl bg-blue-500/5 hover:bg-blue-500/10 border border-blue-500/10 hover:border-blue-500/30 text-blue-600 transition-all group"
                >
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-500 group-hover:scale-110 transition-transform">
                            <MessageSquare size={16} />
                        </div>
                        <span className="font-bold text-sm md:text-base">{contact.name}</span>
                    </div>
                    <ExternalLink size={16} className="opacity-50 group-hover:opacity-100 transition-opacity" />
                </a>
            ))}
            <p className="text-xs text-gray-400 text-center mt-2">
                请选择任意一位客服进行咨询
            </p>
        </div>,
        '联系客服',
        'info',
        '关闭'
    );
};
