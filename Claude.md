# Agora Web SDK Mass Subscribe/Unsubscribe Demo

## Project Overview
Modified Agora Web SDK basic video call demo to support a 128-host live broadcasting environment with manual subscription controls and mass subscribe/unsubscribe functionality.

## Key Changes Made

### 1. Live Broadcasting Mode
- Changed client mode from `rtc` to `live`
- Added role selection UI (Host/Audience) in join form
- Implemented role-based behavior:
  - **Host**: Can publish video/audio streams
  - **Audience**: Can only subscribe to host streams

### 2. Manual Subscription Control
- **Removed automatic subscription** behavior from `handleUserPublished`
- Users now manually select which hosts to subscribe to
- Added available users tracking system with media type detection

### 3. Mass Subscribe/Unsubscribe Implementation
- Integrated Agora's `massSubscribe()` and `massUnsubscribe()` APIs
- Support for batch operations on multiple selected users
- Efficient subscription management for large-scale channels

### 4. Enhanced User Interface
Added comprehensive Remote Users Control Panel:
- **Available Remote Users List**: Shows all publishing hosts with checkboxes
- **Individual Controls**: Subscribe/Unsubscribe buttons for each user
- **Batch Controls**: Mass Subscribe/Unsubscribe buttons for selected users
- **Subscribed Users List**: Shows currently subscribed users with management options
- **Real-time Updates**: Dynamic UI updates as users join/leave or publish/unpublish

### 5. Code Architecture Improvements
- Added state management for `availableUsers`, `subscribedUsers`, and `userRole`
- Implemented UI management functions for user list handling
- Enhanced event handlers for user published/unpublished events
- Added error handling for subscription operations

## Files Modified

### index.html
- Added role selection dropdown
- Added Remote Users Control Panel with dual-column layout
- Added checkboxes and buttons for user management

### index.js
- Changed client mode to 'live'
- Added role-based join logic with `setClientRole()`
- Removed automatic subscription in event handlers
- Implemented manual subscription functions
- Added mass subscribe/unsubscribe functionality
- Added comprehensive UI management functions

### index.css
- Added styles for remote control panel
- Styled user lists with scrollable containers
- Added responsive design for mobile devices
- Enhanced form controls and button layouts

## Usage Instructions

1. **Join Channel**: Enter App ID, Token (optional), Channel name, and select role
2. **Host Mode**: Publish video/audio automatically after joining
3. **Audience Mode**: Join as viewer, manually select hosts to subscribe to
4. **Manual Control**: Use Remote Users Control panel to:
   - Select users via checkboxes
   - Subscribe/unsubscribe individually or in batches
   - View subscribed users and manage subscriptions

## Technical Features

- **Scalable Design**: Supports up to 128 hosts in live broadcasting mode
- **Efficient API Usage**: Leverages Agora's mass subscription APIs for performance
- **Dynamic UI**: Real-time updates based on user presence and media publication
- **Error Handling**: Comprehensive error handling for subscription operations
- **Responsive Design**: Mobile-friendly interface with adaptive layouts

## API Integration

- `client.setClientRole()` - Set user role for live broadcasting
- `client.massSubscribe()` - Subscribe to multiple users efficiently
- `client.massUnsubscribe()` - Unsubscribe from multiple users efficiently
- Enhanced event handling for `user-published` and `user-unpublished` events