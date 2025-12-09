// CREATING SYNTH STATE
let synthManager = {
    synth: null,
    filter: null,
    audioStarted: false,
    currentNote: null,
    activeBox: null,
    currentVolume: 0,
    currentFilterFreq: 20000
};

// INITIALIZING SYNTH
function initSynth() {

    // Create Filter
    synthManager.filter = new Tone.Filter({
        frequency: 20000,
        type: 'lowpass'
    }).toDestination();
    
    // Create Synth
    synthManager.synth = new Tone.Synth({
        oscillator: { type: "sine" }
    }).connect(synthManager.filter);
    
    // Start Muted
    synthManager.synth.volume.value = -Infinity;
}

// CREATING KEYMAP
const keyMap = {
    'a': 'C4',
    'w': 'C#4',
    's': 'D4',
    'e': 'D#4',
    'd': 'E4',
    'f': 'F4',
    't': 'F#4',
    'g': 'G4',
    'y': 'G#4',
    'h': 'A4',
    'u': 'A#4',
    'j': 'B4',
    'k': 'C5',
    'o': 'C#5',
    'l': 'D5',
    'p': 'D#5',
    ';': 'E5'
}

// A-FRAME WAVEFORM SELECTOR BEHAVIOR
AFRAME.registerComponent('waveform-selector', {
    schema: { waveform: { type: 'string', default: 'sine' } },
    
    init: function() {
        
        // Setting Up Visual Feedback
        this.originalColor = '#FFFFFF';
        this.activeColor = '#ffff00';
        
        // On Mouse Click
        this.el.addEventListener('click', async () => {

            // Enable ToneJS
            if (!synthManager.audioStarted) {
                await Tone.start();
                synthManager.audioStarted = true;
                console.log('Audio started');
            }
            
            // Disable Last Waveform
            if (synthManager.activeBox && synthManager.activeBox !== this.el) {
                const prevComponent = synthManager.activeBox.components['waveform-selector'];
                prevComponent.el.setAttribute('scale', '1 1 1');
                prevComponent.el.setAttribute('color', prevComponent.originalColor);
            }
            
            // Enable New Waveform
            this.el.setAttribute('scale', '1.3 1.3 1.3');
            this.el.setAttribute('color', this.activeColor);
            synthManager.activeBox = this.el;
            
            // Set Parameters
            synthManager.synth.oscillator.type = this.data.waveform;
            
            // Apply Current Volume
            if (synthManager.currentVolume === 0 && !synthManager.volumeSliderUsed) {
                synthManager.synth.volume.value = 0;
            } else { synthManager.synth.volume.value = synthManager.currentVolume; }
            
        });
    }
});

// A-FRAME VOLUME SLIDER COMPONENT
AFRAME.registerComponent('volume-slider', {
    init: function() {

        // Setting Up Visual Feedback
        this.raycaster = null;
        this.baseColor = { r: 155, g: 89, b: 182 }; // #9b59b6
        
        // Detect Gaze Enter
        this.el.addEventListener('raycaster-intersected', (e) => {
            this.raycaster = e.detail.el;
        });
        
        // Detect Gaze Leave
        this.el.addEventListener('raycaster-intersected-cleared', () => {
            this.raycaster = null;
        });
    },
    
    
    // Setting Volume
    tick: function() {

        // Handle Disabled Synth
        if (!this.raycaster || !synthManager.activeBox) return;
        
        const intersection = this.raycaster.components.raycaster.getIntersection(this.el);
        if (intersection) {
            
            // Get Local X-Coordinate
            const localX = intersection.point.x - this.el.object3D.position.x;
            const planeHalfWidth = 2.5;
            
            
            // Map X-Position to Volume (LOGARITHMIC SCALING)
            const normalizedX = this.mapRange(localX, -planeHalfWidth, planeHalfWidth, 0, 1);
            const volume = -60 * Math.pow(1 - normalizedX, 2);
            
            // Apply Volume
            synthManager.synth.volume.value = volume;
            synthManager.currentVolume = volume;
            synthManager.volumeSliderUsed = true;
            
            // Handle Visual Feedback (Opacity and Color)
            // Note: Visual feedback implementation provided by Claude. 
            const brightness = this.mapRange(volume, -60, 0, 0.3, 1.0);
            const r = Math.floor(this.baseColor.r * brightness);
            const g = Math.floor(this.baseColor.g * brightness);
            const b = Math.floor(this.baseColor.b * brightness);
            this.el.setAttribute('color', `rgb(${r}, ${g}, ${b})`);
        }
    },
    
    // Defining Map Function
    mapRange: function(value, inMin, inMax, outMin, outMax) {
        return (value - inMin) * (outMax - outMin) / (inMax - inMin) + outMin;
    }
});

// LOW PASS FILTER SLIDER COMPONENT
AFRAME.registerComponent('filter-slider', {
    init: function() {

        // Setting Up Visual Feedback
        this.raycaster = null;
        this.baseColor = { r: 52, g: 73, b: 94 }; // #34495e
        
        // Detect Gaze Enter
        this.el.addEventListener('raycaster-intersected', (e) => {
            this.raycaster = e.detail.el;
        });
        
        // Detect Gaze Leave
        this.el.addEventListener('raycaster-intersected-cleared', () => {
            this.raycaster = null;
        });
    },
    
    // Setting Filter
    tick: function() {
        if (!this.raycaster || !synthManager.activeBox) return;
        
        const intersection = this.raycaster.components.raycaster.getIntersection(this.el);
        if (intersection) {
            
            // Get Local X-Coordinate
            const localX = intersection.point.x - this.el.object3D.position.x;
            const planeHalfWidth = 2.5;
            
            // Map X-Position to Filter (logarithmic scaling for lower cutoff)
            const normalizedX = this.mapRange(localX, -planeHalfWidth, planeHalfWidth, 0, 1);
            const frequency = 50 * Math.pow(400, normalizedX);
            
            // Apply Filter Cutoff Frequency
            synthManager.filter.frequency.value = frequency;
            synthManager.currentFilterFreq = frequency;
            
            // Handle Visual Feedback (Opacity and Color)
            // Note: Visual feedback implementation provided by Claude. 
            const brightness = Math.log(frequency / 50) / Math.log(400);
            const r = Math.floor(this.baseColor.r * this.mapRange(brightness, 0, 1, 0.3, 1.0));
            const g = Math.floor(this.baseColor.g * this.mapRange(brightness, 0, 1, 0.3, 1.0));
            const b = Math.floor(this.baseColor.b * this.mapRange(brightness, 0, 1, 0.3, 1.0));
            this.el.setAttribute('color', `rgb(${r}, ${g}, ${b})`);
        }
    },
    
    // Define Map Function
    mapRange: function(value, inMin, inMax, outMin, outMax) {
        return (value - inMin) * (outMax - outMin) / (inMax - inMin) + outMin;
    }
});

// ON PAGE LOAD
window.addEventListener('load', () => {
    initSynth();
});

// Keyboard controls
document.addEventListener('keydown', (e) => {
    // Handle Disabled Synth
    if (!synthManager.activeBox) return;

    // Get Key
    const key = e.key.toLowerCase();

    // Handle Retriggering
    if (synthManager.currentNote === key) return;

    // Play Appropriate Note on Press
    if (keyMap[key]) {
        synthManager.currentNote = key;
        synthManager.synth.triggerAttack(keyMap[key]);
    }
});

document.addEventListener('keyup', (e) => {
    // Handle Disabled Synth
    if (!synthManager.activeBox) return;
    
    // Get Key
    const key = e.key.toLowerCase();
    
    // Stop Appropriate Note on Release
    if (keyMap[key] && synthManager.currentNote === key) {
        synthManager.synth.triggerRelease();
        synthManager.currentNote = null;
    }
});