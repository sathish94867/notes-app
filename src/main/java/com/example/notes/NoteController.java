package com.example.notes;

import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
public class NoteController {

    private final NoteRepository repo;

    public NoteController(NoteRepository repo) {
        this.repo = repo;
    }

    // Render health check / quick test
    @GetMapping("/")
    public String home() {
        return "Notes API is running";
    }

    // List all notes, or search with ?q=keyword
    @GetMapping("/api/notes")
    public List<Note> list(@RequestParam(required = false) String q) {
        if (q == null || q.isBlank()) {
            return repo.findAllByOrderByIdDesc();
        }
        return repo.search(q.trim());
    }

    @PostMapping("/api/notes")
    @ResponseStatus(HttpStatus.CREATED)
    public Note add(@Valid @RequestBody Note note) {
        note.setId(null);
        return repo.save(note);
    }

    @PutMapping("/api/notes/{id}")
    public ResponseEntity<Note> edit(@PathVariable Long id, @Valid @RequestBody Note updated) {
        return repo.findById(id).map(n -> {
            n.setTitle(updated.getTitle());
            n.setContent(updated.getContent());
            return ResponseEntity.ok(repo.save(n));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/api/notes/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        if (!repo.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        repo.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}
