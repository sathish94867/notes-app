package com.example.notes;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface NoteRepository extends JpaRepository<Note, Long> {

    List<Note> findAllByOrderByIdDesc();

    @Query("SELECT n FROM Note n WHERE LOWER(n.title) LIKE LOWER(CONCAT('%', :q, '%')) " +
           "OR LOWER(n.content) LIKE LOWER(CONCAT('%', :q, '%')) ORDER BY n.id DESC")
    List<Note> search(@Param("q") String q);
}
