$(function() {
    // Speech Synthesis Setup
    var synth = window.speechSynthesis;
    var msg = new SpeechSynthesisUtterance();
    var voices = synth.getVoices();
    msg.voice = voices[0];
    msg.rate = 1;
    msg.pitch = 1;

    // Variables
    var isProcessing = false;

    // Initialize welcome message with delay
    setTimeout(function() {
    var welcomeMessage = "🌱🌾 Welcome to Agri bot !! 🌾🌱 Hi there! I'm Agri bot, your virtual assistant for Agriculture. How can I assist you today?";
        appendMessage(welcomeMessage, false);
    }, 800);

    // Enhanced message append function
    function appendMessage(message, isUser) {
        var messageClass = isUser ? 'user-message' : 'bot-message';
        var containerClass = isUser ? 'user-container' : 'bot-container';
        
    var logoHTML = isUser ? '' : '<div class="bot-logo"><img src="../static/robo.png" alt="Agri bot Logo"></div>';
        var userImageHTML = isUser ? '<div class="user-image"><img src="../static/user.png" alt="User"></div>' : '';
        
        var messageElement = $(
            '<div class="message-container ' + containerClass + '">' + 
                logoHTML + 
                '<div class="message ' + messageClass + '"></div>' +
                userImageHTML +
            '</div>'
        );
        
        $('.chat-messages').append(messageElement);
        
        // Add entrance animation
        messageElement.css({
            opacity: '0',
            transform: 'translateY(20px)'
        }).animate({
            opacity: '1'
        }, 300).css('transform', 'translateY(0)');

        if (isUser) {
            messageElement.find('.message').text(message);
            // Add ripple effect to user messages
            addRippleEffect(messageElement.find('.message'));
        } else {
            typeMessage(message, messageElement.find('.message'));
        }

        scrollToBottom();
    }

    // Enhanced typing animation
    function typeMessage(message, element, speed = 12) {
        let i = 0;
        element.html('');
        
        const typingInterval = setInterval(() => {
            if (i < message.length) {
                element.html(element.html() + message.charAt(i));
                i++;
                
                // Auto-scroll while typing
                if (i % 5 === 0) {
                    scrollToBottom();
                }
            } else {
                clearInterval(typingInterval);
                scrollToBottom();
            }
        }, speed);
    }

    // Smooth scroll to bottom
    function scrollToBottom() {
        const chatMessages = $('.chat-messages')[0];
        chatMessages.scrollTo({
            top: chatMessages.scrollHeight,
            behavior: 'smooth'
        });
    }

    // Enhanced typing indicator
    function showTypingIndicator() {
        var typingIndicator = $(
            '<div class="message-container bot-container typing-indicator-container">' +
                '<div class="bot-logo"><i class="fas fa-robot"></i></div>' +
                '<div class="typing-indicator">' +
                    '<span></span><span></span><span></span>' +
                '</div>' +
            '</div>'
        );
        
        $('.chat-messages').append(typingIndicator);
        
        // Add entrance animation
        typingIndicator.css({
            opacity: '0',
            transform: 'translateY(10px)'
        }).animate({
            opacity: '1'
        }, 200).css('transform', 'translateY(0)');
        
        scrollToBottom();
    }

    function removeTypingIndicator() {
        $('.typing-indicator-container').fadeOut(200, function() {
            $(this).remove();
        });
    }

    // Button ripple effect
    function addRippleEffect(element) {
        element.on('click', function(e) {
            var ripple = $('<div class="ripple"></div>');
            var rect = this.getBoundingClientRect();
            var size = Math.max(rect.width, rect.height);
            var x = e.clientX - rect.left - size / 2;
            var y = e.clientY - rect.top - size / 2;
            
            ripple.css({
                position: 'absolute',
                width: size + 'px',
                height: size + 'px',
                left: x + 'px',
                top: y + 'px',
                background: 'rgba(255, 255, 255, 0.5)',
                borderRadius: '50%',
                transform: 'scale(0)',
                animation: 'ripple-animation 0.6s ease-out',
                pointerEvents: 'none'
            });
            
            $(this).css('position', 'relative').append(ripple);
            
            setTimeout(() => ripple.remove(), 600);
        });
    }

    // Enhanced input/button states
    function disableInput() {
        $('#messageText').prop('disabled', true).addClass('disabled');
        $('#chatbot-form-btn').prop('disabled', true).addClass('disabled');
        $('#chatbot-form-btn-voice').prop('disabled', true).addClass('disabled');
        
        // Add loading state to send button
        $('#chatbot-form-btn i').removeClass('fa-paper-plane').addClass('fa-spinner fa-spin');
    }

    function enableInput() {
        $('#messageText').prop('disabled', false).removeClass('disabled');
        $('#chatbot-form-btn').prop('disabled', false).removeClass('disabled');
        $('#chatbot-form-btn-voice').prop('disabled', false).removeClass('disabled');
        
        // Remove loading state
        $('#chatbot-form-btn i').removeClass('fa-spinner fa-spin').addClass('fa-paper-plane');
        
        // Focus back to input
        $('#messageText').focus();
    }

    // Enhanced send message function
    function sendMessage() {
        var message = $('#messageText').val().trim();
        
        if (message && !isProcessing) {
            isProcessing = true;
            disableInput();
            
            // Add message with animation
            appendMessage(message, true);
            $('#messageText').val('');
            
            // Show typing indicator after a short delay
            setTimeout(() => {
                showTypingIndicator();
            }, 300);

            // AJAX request
            $.ajax({
                type: "POST",
                url: "/ask",
                data: { messageText: message },
                timeout: 30000, // 30 second timeout
                success: function(response) {
                    setTimeout(() => {
                        removeTypingIndicator();
                        
                        if (response.error) {
                            appendMessage("❌ Error: " + response.error, false);
                        } else {
                            var answer = response.answer;
                            appendMessage(answer, false);

                            // Voice reading if enabled
                            if ($('#voiceReadingCheckbox').is(':checked')) {
                                // Clean text for better speech
                                var cleanText = answer.replace(/[🌱🌾]/g, '').replace(/!!/g, '!');
                                msg.text = cleanText;
                                synth.speak(msg);
                            }
                        }
                        
                        isProcessing = false;
                        enableInput();
                    }, 500);
                },
                error: function(jqXHR, textStatus, errorThrown) {
                    setTimeout(() => {
                        removeTypingIndicator();
                        console.error('AJAX Error:', textStatus, errorThrown);
                        
                        var errorMessage = "😔 Sorry, there was an error processing your request. Please check your connection and try again.";
                        if (textStatus === 'timeout') {
                            errorMessage = "⏱️ Request timed out. Please try again with a shorter question.";
                        }
                        
                        appendMessage(errorMessage, false);
                        isProcessing = false;
                        enableInput();
                    }, 300);
                }
            });
        }
    }

    // Event Handlers
    $('#chatbot-form-btn').click(function(e) {
        e.preventDefault();
        sendMessage();
        addRippleEffect($(this));
    });

    $('#messageText').keypress(function(e) {
        if (e.which === 13 && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    });

    // Enhanced clear chat function
    $('#chatbot-form-btn-clear').click(function(e) {
        e.preventDefault();
        
        // Add confirmation with animation
        if (confirm('🗑️ Are you sure you want to clear the chat history?')) {
            // Animate messages out
            $('.message-container').fadeOut(300, function() {
                $('.chat-messages').empty();
                
                // Re-add welcome message with delay
                setTimeout(() => {
                    var welcomeMessage = "🌱🌾 Welcome back to Agri bot !! 🌾🌱 Chat cleared! How can I help you with agriculture today?";
                    appendMessage(welcomeMessage, false);
                }, 200);
            });
        }
        
        addRippleEffect($(this));
    });

    // Enhanced voice input
    $('#chatbot-form-btn-voice').click(function(e) {
        e.preventDefault();

        if ('webkitSpeechRecognition' in window && !isProcessing) {
            var recognition = new webkitSpeechRecognition();
            recognition.lang = 'en-US';
            recognition.interimResults = false;
            recognition.maxAlternatives = 1;
            recognition.continuous = false;

            // Visual feedback for voice recording
            var $voiceBtn = $(this);
            var $icon = $voiceBtn.find('i');
            
            $voiceBtn.addClass('recording');
            $icon.removeClass('fa-microphone').addClass('fa-stop-circle');
            
            // Add pulsing effect
            $voiceBtn.css({
                animation: 'pulse 1s infinite',
                background: 'linear-gradient(135deg, #ff6b6b 0%, #ff8e8e 100%)'
            });

            recognition.start();

            // Reset visual state
            function resetVoiceButton() {
                $voiceBtn.removeClass('recording');
                $icon.removeClass('fa-stop-circle').addClass('fa-microphone');
                $voiceBtn.css({
                    animation: 'none',
                    background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)'
                });
            }

            recognition.onresult = function(event) {
                var speechResult = event.results[0][0].transcript;
                $('#messageText').val(speechResult);
                
                // Add typing effect to show what was captured
                $('#messageText').addClass('voice-input');
                setTimeout(() => {
                    $('#messageText').removeClass('voice-input');
                    sendMessage();
                }, 500);
                
                resetVoiceButton();
            };

            recognition.onerror = function(event) {
                console.error('Speech recognition error:', event.error);
                resetVoiceButton();
                
                // Show user-friendly error message
                var errorMsg = 'Voice input failed. ';
                switch(event.error) {
                    case 'no-speech':
                        errorMsg += 'No speech detected. Please try again.';
                        break;
                    case 'network':
                        errorMsg += 'Network error. Please check your connection.';
                        break;
                    case 'not-allowed':
                        errorMsg += 'Microphone access denied. Please allow microphone access.';
                        break;
                    default:
                        errorMsg += 'Please try again.';
                }
                
                // Show temporary error message
                showTemporaryMessage(errorMsg, 'error');
            };

            recognition.onend = function() {
                resetVoiceButton();
            };

            // Stop recording if clicked again
            $voiceBtn.one('click', function(e) {
                e.preventDefault();
                recognition.stop();
            });

        } else {
            var message = 'voice-not-supported';
            if (isProcessing) {
                message = 'Please wait for the current message to complete.';
            } else {
                message = '🎤 Voice input is not supported in this browser. Please try Chrome or Safari.';
            }
            showTemporaryMessage(message, 'warning');
        }
        
        addRippleEffect($(this));
    });

    // Voice reading toggle
    $('#voiceReadingCheckbox').change(function() {
        if (!$(this).is(':checked')) {
            synth.cancel();
        } else {
            // Show confirmation
            showTemporaryMessage('🔊 Voice reading enabled!', 'success');
        }
    });

    // Temporary message system
    function showTemporaryMessage(message, type = 'info') {
        var tempMsg = $(`
            <div class="temp-message temp-${type}">
                <div class="temp-message-content">
                    <span>${message}</span>
                    <button class="temp-close">&times;</button>
                </div>
            </div>
        `);
        
        $('body').append(tempMsg);
        
        // Style the temporary message
        tempMsg.css({
            position: 'fixed',
            top: '20px',
            right: '20px',
            zIndex: '10000',
            maxWidth: '300px',
            padding: '12px 16px',
            borderRadius: '8px',
            fontSize: '14px',
            fontWeight: '500',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
            transform: 'translateX(100%)',
            transition: 'all 0.3s ease'
        });
        
        // Set colors based on type
        var colors = {
            info: { bg: '#3182ce', color: 'white' },
            success: { bg: '#38a169', color: 'white' },
            warning: { bg: '#d69e2e', color: 'white' },
            error: { bg: '#e53e3e', color: 'white' }
        };
        
        tempMsg.css({
            background: colors[type].bg,
            color: colors[type].color
        });
        
        // Animate in
        setTimeout(() => {
            tempMsg.css('transform', 'translateX(0)');
        }, 10);
        
        // Auto remove after 4 seconds
        setTimeout(() => {
            tempMsg.css('transform', 'translateX(100%)');
            setTimeout(() => tempMsg.remove(), 300);
        }, 4000);
        
        // Manual close
        tempMsg.find('.temp-close').click(() => {
            tempMsg.css('transform', 'translateX(100%)');
            setTimeout(() => tempMsg.remove(), 300);
        });
    }

    // Enhanced input focus effects
    $('#messageText').on('focus', function() {
        $(this).closest('.input-wrapper').addClass('focused');
    }).on('blur', function() {
        $(this).closest('.input-wrapper').removeClass('focused');
    });

    // Keyboard shortcuts
    $(document).keydown(function(e) {
        // Ctrl/Cmd + K to focus input
        if ((e.ctrlKey || e.metaKey) && e.keyCode === 75) {
            e.preventDefault();
            $('#messageText').focus();
        }
        
        // Ctrl/Cmd + L to clear chat
        if ((e.ctrlKey || e.metaKey) && e.keyCode === 76) {
            e.preventDefault();
            $('#chatbot-form-btn-clear').click();
        }
        
        // Escape to stop voice input or cancel current processing
        if (e.keyCode === 27) {
            if (window.speechRecognition) {
                window.speechRecognition.stop();
            }
            synth.cancel();
        }
    });

    // Add CSS for voice input effect and temporary messages
    $('<style>').text(`
        @keyframes pulse {
            0% { box-shadow: 0 0 0 0 rgba(255, 107, 107, 0.7); }
            70% { box-shadow: 0 0 0 10px rgba(255, 107, 107, 0); }
            100% { box-shadow: 0 0 0 0 rgba(255, 107, 107, 0); }
        }
        
        .voice-input {
            border-color: #38a169 !important;
            box-shadow: 0 0 0 3px rgba(56, 161, 105, 0.3) !important;
        }
        
        .temp-message-content {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
        }
        
        .temp-close {
            background: none;
            border: none;
            color: inherit;
            font-size: 18px;
            cursor: pointer;
            padding: 0;
            margin-left: 8px;
            opacity: 0.8;
            transition: opacity 0.2s;
        }
        
        .temp-close:hover {
            opacity: 1;
        }
        
        .input-wrapper.focused .input-border {
            transform: scaleX(1);
        }
        
        .input-border {
            position: absolute;
            bottom: 0;
            left: 50%;
            width: 100%;
            height: 2px;
            background: linear-gradient(135deg, #4facfe, #00f2fe);
            transform: translateX(-50%) scaleX(0);
            transition: transform 0.3s ease;
            border-radius: 1px;
        }
        
        .recording {
            animation: recording-pulse 1s infinite !important;
        }
        
        @keyframes recording-pulse {
            0% { transform: scale(1); box-shadow: 0 4px 15px rgba(255, 107, 107, 0.4); }
            50% { transform: scale(1.05); box-shadow: 0 6px 20px rgba(255, 107, 107, 0.6); }
            100% { transform: scale(1); box-shadow: 0 4px 15px rgba(255, 107, 107, 0.4); }
        }
        
        .disabled {
            opacity: 0.6 !important;
            cursor: not-allowed !important;
            transform: none !important;
        }
    `).appendTo('head');

    // Initialize tooltips for buttons
    $('#chatbot-form-btn').attr('title', 'Send message (Enter)');
    $('#chatbot-form-btn-voice').attr('title', 'Voice input (Click to start/stop)');
    $('#chatbot-form-btn-clear').attr('title', 'Clear chat (Ctrl+L)');

    // Add welcome animation to status indicator
    setTimeout(() => {
        $('.status-dot').css('animation', 'pulse 2s infinite');
    }, 1000);

    // Performance optimization - debounce scroll events
    let scrollTimeout;
    $('.chat-messages').on('scroll', function() {
        clearTimeout(scrollTimeout);
        scrollTimeout = setTimeout(() => {
            // Add any scroll-based functionality here
        }, 100);
    });

    // Initialize app
    console.log('🌱 Agri bot initialized successfully!');
    
    // Focus input on load
    setTimeout(() => {
        $('#messageText').focus();
    }, 1000);
});