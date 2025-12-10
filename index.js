// create Agora client
var client = AgoraRTC.createClient({ mode: "live", codec: "vp8" });

var localTracks = {
  videoTrack: null,
  audioTrack: null
};
var remoteUsers = {};
var availableUsers = {};
var subscribedUsers = {};
var userRole = "host";
// Agora client options
var options = {
  appid: null,
  channel: null,
  uid: null,
  token: null
};

// the demo can auto join channel with params in url
$(() => {
  var urlParams = new URL(location.href).searchParams;
  options.appid = urlParams.get("appid");
  options.channel = urlParams.get("channel");
  options.token = urlParams.get("token");
  if (options.appid && options.channel) {
    $("#appid").val(options.appid);
    $("#token").val(options.token);
    $("#channel").val(options.channel);
    $("#join-form").submit();
  }
})

$("#join-form").submit(async function (e) {
  e.preventDefault();
  $("#join").attr("disabled", true);
  try {
    options.appid = $("#appid").val();
    options.token = $("#token").val();
    options.channel = $("#channel").val();
    userRole = $("#role").val();
    await join();
    if(options.token) {
      $("#success-alert-with-token").css("display", "block");
    } else {
      $("#success-alert a").attr("href", `index.html?appid=${options.appid}&channel=${options.channel}&token=${options.token}`);
      $("#success-alert").css("display", "block");
    }
  } catch (error) {
    console.error(error);
  } finally {
    $("#leave").attr("disabled", false);
  }
})

$("#leave").click(function (e) {
  leave();
})

async function join() {

  // Set client role for live broadcasting
  await client.setClientRole(userRole);

  // add event listener to track remote users (but not auto-subscribe)
  client.on("user-published", handleUserPublished);
  client.on("user-unpublished", handleUserUnpublished);

  // join a channel
  options.uid = await client.join(options.appid, options.channel, options.token || null);
  
  // Only hosts create and publish local tracks
  if (userRole === "host") {
    // create local tracks, using microphone and camera
    [localTracks.audioTrack, localTracks.videoTrack] = await Promise.all([
      AgoraRTC.createMicrophoneAudioTrack(),
      AgoraRTC.createCameraVideoTrack()
    ]);
    
    // play local video track
    localTracks.videoTrack.play("local-player");
    $("#local-player-name").text(`localVideo(${options.uid}) - Host`);

    // publish local tracks to channel
    await client.publish(Object.values(localTracks));
    console.log("publish success");
  } else {
    $("#local-player-name").text(`User(${options.uid}) - Audience`);
  }

  // Show remote control panel
  $("#remote-control-panel").show();
  setupRemoteControlHandlers();
}

async function leave() {
  for (trackName in localTracks) {
    var track = localTracks[trackName];
    if(track) {
      track.stop();
      track.close();
      localTracks[trackName] = undefined;
    }
  }

  // remove remote users and player views
  remoteUsers = {};
  availableUsers = {};
  subscribedUsers = {};
  $("#remote-playerlist").html("");
  $("#available-users").html("");
  $("#subscribed-users").html("");

  // hide remote control panel
  $("#remote-control-panel").hide();

  // leave the channel
  await client.leave();

  $("#local-player-name").text("");
  $("#join").attr("disabled", false);
  $("#leave").attr("disabled", true);
  console.log("client leaves channel success");
}

async function subscribe(user, mediaType) {
  const uid = user.uid;
  // subscribe to a remote user
  await client.subscribe(user, mediaType);
  console.log("subscribe success");
  if (mediaType === 'video') {
    const player = $(`
      <div id="player-wrapper-${uid}">
        <p class="player-name">remoteUser(${uid})</p>
        <div id="player-${uid}" class="player"></div>
      </div>
    `);
    $("#remote-playerlist").append(player);
    user.videoTrack.play(`player-${uid}`);
  }
  if (mediaType === 'audio') {
    user.audioTrack.play();
  }
}

function handleUserPublished(user, mediaType) {
  const id = user.uid;
  remoteUsers[id] = user;
  
  // Add user to available users list instead of auto-subscribing
  if (!availableUsers[id]) {
    availableUsers[id] = { user: user, mediaTypes: new Set() };
    addUserToAvailableList(user);
  }
  availableUsers[id].mediaTypes.add(mediaType);
  
  // Update the available user display
  updateAvailableUserDisplay(user);
}

function handleUserUnpublished(user, mediaType) {
  const id = user.uid;
  
  if (availableUsers[id]) {
    availableUsers[id].mediaTypes.delete(mediaType);
    
    // If user has no more published media, remove from available users
    if (availableUsers[id].mediaTypes.size === 0) {
      delete availableUsers[id];
      $(`#available-user-${id}`).remove();
    } else {
      updateAvailableUserDisplay(user);
    }
  }
  
  if (subscribedUsers[id]) {
    // Remove from subscribed list and player
    delete subscribedUsers[id];
    $(`#subscribed-user-${id}`).remove();
    $(`#player-wrapper-${id}`).remove();
  }
  
  delete remoteUsers[id];
}

// UI Management Functions
function addUserToAvailableList(user) {
  const uid = user.uid;
  const userItem = $(`
    <div class="user-item" id="available-user-${uid}">
      <div class="form-check">
        <input class="form-check-input user-checkbox" type="checkbox" value="${uid}" id="check-${uid}">
        <label class="form-check-label" for="check-${uid}">
          User ${uid} <span id="media-types-${uid}" class="text-muted"></span>
        </label>
        <button class="btn btn-sm btn-outline-primary ml-2" onclick="subscribeToUser(${uid})">Subscribe</button>
      </div>
    </div>
  `);
  $("#available-users").append(userItem);
}

function updateAvailableUserDisplay(user) {
  const uid = user.uid;
  if (availableUsers[uid]) {
    const mediaTypes = Array.from(availableUsers[uid].mediaTypes).join(', ');
    $(`#media-types-${uid}`).text(`(${mediaTypes})`);
  }
}

function addUserToSubscribedList(user) {
  const uid = user.uid;
  const userItem = $(`
    <div class="user-item" id="subscribed-user-${uid}">
      <div class="form-check">
        <input class="form-check-input subscribed-user-checkbox" type="checkbox" value="${uid}" id="sub-check-${uid}">
        <label class="form-check-label" for="sub-check-${uid}">
          User ${uid}
        </label>
        <button class="btn btn-sm btn-outline-danger ml-2" onclick="unsubscribeFromUser(${uid})">Unsubscribe</button>
      </div>
    </div>
  `);
  $("#subscribed-users").append(userItem);
}

// Subscription Functions
async function subscribeToUser(uid) {
  const user = remoteUsers[uid];
  if (!user || subscribedUsers[uid]) return;

  const mediaTypes = Array.from(availableUsers[uid].mediaTypes);
  
  try {
    for (const mediaType of mediaTypes) {
      await subscribe(user, mediaType);
    }
    
    // Move user to subscribed list
    subscribedUsers[uid] = user;
    addUserToSubscribedList(user);
    $(`#available-user-${uid}`).remove();
    
    console.log(`Subscribed to user ${uid}`);
  } catch (error) {
    console.error(`Failed to subscribe to user ${uid}:`, error);
  }
}

async function unsubscribeFromUser(uid) {
  if (!subscribedUsers[uid]) return;

  try {
    await client.unsubscribe(subscribedUsers[uid]);
    
    // Remove from subscribed list and add back to available
    delete subscribedUsers[uid];
    $(`#subscribed-user-${uid}`).remove();
    $(`#player-wrapper-${uid}`).remove();
    
    // Add back to available users if still publishing
    if (availableUsers[uid]) {
      addUserToAvailableList(availableUsers[uid].user);
      updateAvailableUserDisplay(availableUsers[uid].user);
    }
    
    console.log(`Unsubscribed from user ${uid}`);
  } catch (error) {
    console.error(`Failed to unsubscribe from user ${uid}:`, error);
  }
}

// Mass Subscribe/Unsubscribe Functions
async function massSubscribeSelected() {
  const selectedUsers = [];
  $(".user-checkbox:checked").each(function() {
    const uid = parseInt($(this).val());
    if (remoteUsers[uid] && !subscribedUsers[uid]) {
      selectedUsers.push(remoteUsers[uid]);
    }
  });

  if (selectedUsers.length === 0) {
    alert("Please select users to subscribe to");
    return;
  }

  try {
    // Create subscription lists for video and audio
    const videoSubscriptions = selectedUsers.map(user => ({user, mediaType: 'video'}));
    const audioSubscriptions = selectedUsers.map(user => ({user, mediaType: 'audio'}));
    
    // Use massSubscribe API with correct format
    const videoResults = await client.massSubscribe(videoSubscriptions);
    const audioResults = await client.massSubscribe(audioSubscriptions);
    
    // Process results and update UI
    const allResults = [...videoResults, ...audioResults];
    const subscribedUIDs = new Set();
    
    for (const {track, mediaType, error} of allResults) {
      if (error) {
        console.error(`Failed to subscribe to ${mediaType}:`, error);
        continue;
      }
      
      if (track) {
        const uid = track.getUserId();
        subscribedUIDs.add(uid);
        
        // Store track in the user object
        const userObj = selectedUsers.find(u => u.uid === uid);
        if (userObj) {
          if (mediaType === 'video') {
            userObj.videoTrack = track;
          } else if (mediaType === 'audio') {
            userObj.audioTrack = track;
          }
        }
      }
    }
    
    // Update UI for successfully subscribed users
    subscribedUIDs.forEach(uid => {
      const user = selectedUsers.find(u => u.uid === uid);
      if (user) {
        subscribedUsers[uid] = user;
        
        // Create video player
        if (user.videoTrack) {
          const player = $(`
            <div id="player-wrapper-${uid}">
              <p class="player-name">remoteUser(${uid})</p>
              <div id="player-${uid}" class="player"></div>
            </div>
          `);
          $("#remote-playerlist").append(player);
          user.videoTrack.play(`player-${uid}`);
        }
        
        // Play audio
        if (user.audioTrack) {
          user.audioTrack.play();
        }
        
        // Move to subscribed list
        addUserToSubscribedList(user);
        $(`#available-user-${uid}`).remove();
      }
    });
    
    console.log(`Mass subscribed to ${subscribedUIDs.size} users`);
  } catch (error) {
    console.error("Mass subscribe failed:", error);
  }
}

async function massUnsubscribeSelected() {
  const selectedUsers = [];
  $(".subscribed-user-checkbox:checked").each(function() {
    const uid = parseInt($(this).val());
    if (subscribedUsers[uid]) {
      selectedUsers.push(subscribedUsers[uid]);
    }
  });

  if (selectedUsers.length === 0) {
    alert("Please select users to unsubscribe from");
    return;
  }

  try {
    // Use massUnsubscribe API with correct format
    const unsubscribeList = selectedUsers.map(user => ({user}));
    await client.massUnsubscribe(unsubscribeList);
    
    // Update UI for all unsubscribed users
    selectedUsers.forEach(user => {
      const uid = user.uid;
      delete subscribedUsers[uid];
      $(`#subscribed-user-${uid}`).remove();
      $(`#player-wrapper-${uid}`).remove();
      
      // Add back to available users if still publishing
      if (availableUsers[uid]) {
        addUserToAvailableList(availableUsers[uid].user);
        updateAvailableUserDisplay(availableUsers[uid].user);
      }
    });
    
    console.log(`Mass unsubscribed from ${selectedUsers.length} users`);
  } catch (error) {
    console.error("Mass unsubscribe failed:", error);
  }
}

// Setup event handlers for remote control panel
function setupRemoteControlHandlers() {
  $("#mass-subscribe").off("click").on("click", massSubscribeSelected);
  $("#mass-unsubscribe").off("click").on("click", massUnsubscribeSelected);
}