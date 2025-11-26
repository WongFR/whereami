let map;
let userMarker = null;
let clickedMarker = null;
let selectedCoordinate = null; // Store the coordinate clicked by user
let selectedPlaceId = null; // Store the place ID if clicked on a place
let userLocation = null; // Store user's current location
let placesService = null; // Google Places Service

function appendMessage(text, sender = "ai") {
  const div = document.createElement("div");
  div.className = `message ${sender}`;
  
  const content = document.createElement("div");
  content.className = "message-content";
  
  // For AI messages, render Markdown; for user messages, use plain text (security)
  if (sender === "ai" && typeof marked !== "undefined") {
    // Render Markdown for AI responses
    content.innerHTML = marked.parse(text);
  } else {
    // Plain text for user messages (prevent XSS)
    content.textContent = text;
  }
  
  div.appendChild(content);
  document.getElementById("messages").appendChild(div);
  div.scrollIntoView({ behavior: "smooth" });
}

// --- Initialize Map ---
function initMap() {
  map = new google.maps.Map(document.getElementById("map"), {
    zoom: 14,
    center: { lat: 0, lng: 0 },
    mapTypeControl: true,
    streetViewControl: true,
    fullscreenControl: true
  });

  // Initialize Places Service
  placesService = new google.maps.places.PlacesService(map);

  // 1. Get user's current location
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;

        map.setCenter({ lat, lng });

        userMarker = new google.maps.Marker({
          map,
          position: { lat, lng },
          icon: {
            url: "/asserts/user.png",
            scaledSize: new google.maps.Size(32, 32)
          },
          title: "Your Location"
        });

        // Store user's current location
        userLocation = { lat, lng };

        appendMessage("Your location has been displayed on the map.", "ai");
      },
      () => alert("Unable to get your location")
    );
  }

  // 2. Click map to record coordinate and find place (doesn't send request)
  map.addListener("click", (e) => {
    const lat = e.latLng.lat();
    const lng = e.latLng.lng();

    // Remove previous marker
    if (clickedMarker) clickedMarker.setMap(null);

    // Add new marker
    clickedMarker = new google.maps.Marker({
      map,
      position: { lat, lng },
      animation: google.maps.Animation.DROP,
      title: "Selected Location"
    });

    // Record coordinate
    selectedCoordinate = { lat, lng };
    selectedPlaceId = null; // Reset place ID
    
    // Try to find a nearby place at the clicked location
    if (placesService) {
      const request = {
        location: { lat, lng },
        radius: 50, // Search within 50 meters
        type: ['establishment', 'point_of_interest']
      };

      placesService.nearbySearch(request, (results, status) => {
        if (status === google.maps.places.PlacesServiceStatus.OK && results && results.length > 0) {
          // Use the closest place
          const place = results[0];
          selectedPlaceId = place.place_id;
          console.log("Found place:", place.name, "ID:", place.place_id);
        }
      });
    }
    
    // Update input placeholder
    const input = document.getElementById("msgInput");
    input.placeholder = "Location selected. Type your question...";
    input.focus();
    
    // Add visual indicator
    input.classList.add("has-location");
  });
}

// --- Send Message Function ---
async function sendMessage() {
  const text = document.getElementById("msgInput").value.trim();
  if (!text && !selectedCoordinate) return;

  // Show user messages
  if (text) {
    appendMessage(text, "me");
  }

  // Clear input and reset placeholder
  const input = document.getElementById("msgInput");
  input.value = "";
  input.placeholder = "Ask the agent...";
  input.classList.remove("has-location");

  // Prepare request body
  const requestBody = {
    message: text || "",
  };
  
  // Add user's current location if available
  if (userLocation) {
    requestBody.userLocation = userLocation;
  }
  
  // Add coordinate if selected
  if (selectedCoordinate) {
    requestBody.coordinate = selectedCoordinate;
  }
  
  // Add place ID if found
  if (selectedPlaceId) {
    requestBody.placeId = selectedPlaceId;
  }

  // Show loading indicator
  const loadingDiv = document.createElement("div");
  loadingDiv.className = "message ai loading";
  loadingDiv.innerHTML = '<div class="message-content">Thinking...</div>';
  document.getElementById("messages").appendChild(loadingDiv);
  loadingDiv.scrollIntoView({ behavior: "smooth" });

  // Send request
  try {
    const res = await fetch("http://localhost:8000/ask-agent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(requestBody),
    });

    const data = await res.json();
    
    // Remove loading indicator
    loadingDiv.remove();
    
    appendMessage(data.reply, "ai");
  } catch (error) {
    loadingDiv.remove();
    appendMessage("Failed to send. Please try again.", "ai");
    console.error("Error:", error);
  }
  
  // Clear selected coordinate and place ID after sending
  selectedCoordinate = null;
  selectedPlaceId = null;
  if (clickedMarker) {
    clickedMarker.setMap(null);
    clickedMarker = null;
  }
}

// --- Bind Send Button ---
document.getElementById("sendBtn").onclick = sendMessage;

// --- Support Enter Key to Send ---
document.getElementById("msgInput").addEventListener("keypress", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
});

window.onload = initMap;
