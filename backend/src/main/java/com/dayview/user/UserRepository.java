package com.dayview.user;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface UserRepository extends JpaRepository<User, Long> {
    java.util.Optional<User> findByEmail(String email);

    boolean existsByNicknameAndIdNot(String nickname, long id);

    @Query("select count(u.email) from User u where u.email = ?1")
    long countEmail(String email);

    @Query("select count(u.nickname) from User u where u.nickname = ?1")
    long countNickname(String nickname);
}
